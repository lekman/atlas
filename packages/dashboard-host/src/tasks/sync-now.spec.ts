import { describe, expect, test } from "bun:test";
import type { WorklistDocument } from "../core/types";
import { SyncNow } from "./sync-now";
import { FakeConfiguration, FakeLog } from "./tests/fakes";
import type { MiseLookup, ScriptExit, SyncProcesses } from "./types";

const DOCUMENT: WorklistDocument = {
  vault: "vault",
  syncedAt: "s",
  sourceModifiedAt: "m",
  items: [],
  database: { ok: true },
};
const mise: MiseLookup = {
  which: () => "/opt/homebrew/bin/mise",
  exists: () => true,
  home: "/home",
  workingFolder: () => "/",
};

const processes = (
  exits: Record<string, ScriptExit>,
  written: Record<string, string>,
) => {
  const ran: string[][] = [];
  const removed: string[] = [];
  const fake: SyncProcesses = {
    makeTemporaryFolder: async (prefix) => `/temporary/${prefix}1`,
    removeFolder: async (path) => {
      removed.push(path);
    },
    run: async (command, folder, timeout) => {
      ran.push([...command, folder, String(timeout)]);
      const out = command.at(-1) ?? "";
      return (
        exits[out.slice(out.lastIndexOf("/") + 1)] ?? {
          timedOut: false,
          exitCode: 0,
          stderr: "",
        }
      );
    },
    exists: async (path) =>
      Object.hasOwn(written, path.slice(path.lastIndexOf("/") + 1)),
    readText: async (path) =>
      written[path.slice(path.lastIndexOf("/") + 1)] ?? "",
  };
  return { fake, ran, removed };
};

const syncing = (
  fake: SyncProcesses,
  lookup = mise,
  document: () => Promise<WorklistDocument> = async () => DOCUMENT,
) => {
  const log = new FakeLog();
  const sync = new SyncNow({
    worklist: { document },
    processes: fake,
    configuration: new FakeConfiguration(),
    mise: lookup,
    scripts: {
      events: "/code/sync_events.py",
      jira: ["/bin/bun", "/code/src/jira/main.ts"],
    },
    log,
  });
  return { sync, log };
};

describe("SyncNow", () => {
  test("runs the worklist, the calendar and Jira, and cleans up its folder", async () => {
    const { fake, ran, removed } = processes(
      {},
      { "events.json": '{"items": [1]}', "jira.json": '{"ok": true}' },
    );
    const result = await syncing(fake).sync.run();
    expect(Object.keys(result)).toEqual(["tasks", "events", "jira"]);
    expect(result).toEqual({
      tasks: { ok: true, doc: DOCUMENT },
      events: { ok: true, doc: { items: [1] } },
      jira: { ok: true, doc: { ok: true } },
    });
    const folder = "/temporary/dashboard-sync-1";
    expect(ran).toContainEqual([
      "/opt/homebrew/bin/mise",
      "exec",
      "uv@0.11.28",
      "--",
      "uv",
      "run",
      "--no-project",
      "--with",
      "icalendar",
      "--with",
      "recurring-ical-events",
      "python",
      "/code/sync_events.py",
      "/vault/.dashboard/feeds.json",
      `${folder}/events.json`,
      folder,
      "150",
    ]);
    expect(ran).toContainEqual([
      "/bin/bun",
      "/code/src/jira/main.ts",
      "/vault/.dashboard/jira.json",
      `${folder}/jira.json`,
      folder,
      "150",
    ]);
    expect(removed).toEqual([folder]);
  });

  test("names each failure, with only stderr's last line and no URLs", async () => {
    const exits = {
      "events.json": { timedOut: true, exitCode: -9, stderr: "" },
      "jira.json": {
        timedOut: false,
        exitCode: 1,
        stderr:
          "Traceback\n  urlopen(https://feeds.example/cal.ics?key=1)\nURLError: https://jira.example/x failed\n",
      },
    };
    const { fake } = processes(exits, {});
    const { sync, log } = syncing(fake, mise, async () => {
      throw new Error(
        "[Errno 2] No such file or directory: '/vault/Dashboard.md'",
      );
    });
    expect(await sync.run()).toEqual({
      tasks: {
        ok: false,
        error: "[Errno 2] No such file or directory: '/vault/Dashboard.md'",
      },
      events: { ok: false, error: "timed out" },
      jira: { ok: false, error: "URLError: <url> failed" },
    });
    expect(log.lines).toEqual([
      "jira.json failed: URLError: https://jira.example/x failed",
    ]);
  });

  test("says when mise is missing, and when a script wrote nothing", async () => {
    const { fake, ran } = processes({}, {});
    const lookup = { ...mise, which: () => null, exists: () => false };
    expect(await syncing(fake, lookup).sync.run()).toEqual({
      tasks: { ok: true, doc: DOCUMENT },
      events: {
        ok: false,
        error: "mise not found; install it, or put it in ~/.local/bin",
      },
      jira: { ok: false, error: "no output" },
    });
    expect(ran).toHaveLength(1);
  });

  test("refuses a second sync while one runs", async () => {
    const { fake } = processes({}, { "events.json": "{}", "jira.json": "{}" });
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { sync } = syncing(fake, mise, async () => {
      await held;
      return DOCUMENT;
    });
    const first = sync.run();
    await expect(sync.run()).rejects.toThrow("a sync is already running");
    release();
    expect((await first).tasks).toEqual({ ok: true, doc: DOCUMENT });
    expect((await sync.run()).jira).toEqual({ ok: true, doc: {} });
  });
});
