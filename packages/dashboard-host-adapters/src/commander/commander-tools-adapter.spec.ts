import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ClientMaps, Configuration } from "@atlas/dashboard-host";
import { CommanderToolsAdapter } from "./commander-tools-adapter";

const folder = mkdtempSync(join(tmpdir(), "commander-tools-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const configuration: Configuration = {
  folder,
  vault: folder,
  dashboard: join(folder, "Dashboard.md"),
  file: (name) => join(folder, name),
  clients: async (): Promise<ClientMaps> => ({
    headings: {},
    names: { other: "Other" },
    githubOrgs: {},
  }),
};

const tools = (relayOnly: boolean) =>
  CommanderToolsAdapter.create(
    {
      relayOnly,
      searchPath: "/usr/bin:/bin",
      environment: { HOME: folder },
      dayConfiguration: join(folder, "day.json"),
      home: folder,
    },
    {
      configuration,
      tasks: { configuration: async () => null, call: async () => ({}) },
      worklist: {
        document: async () => ({
          vault: "",
          syncedAt: "",
          sourceModifiedAt: "",
          items: [],
          database: {},
        }),
      },
      clock: {
        now: () => new Date("2026-12-11T09:30:00Z"),
        sleep: async () => undefined,
        monotonic: () => 0,
      },
      log: { write: () => undefined },
    },
  ).handlers();

describe("CommanderToolsAdapter", () => {
  test("builds the tools on the configuration folder's files", async () => {
    const answer = await tools(false).commander_requests?.({});
    expect(answer?.content[0]?.text).toBe(
      "commander.json isn't in _Dashboard Sync yet",
    );
    writeFileSync(
      join(folder, "atlas.json"),
      JSON.stringify({ url: "http://mini.example.test" }),
    );
    expect((await tools(false).agents?.({}))?.content[0]?.text).toBe(
      "atlas.json needs an https url",
    );
  });

  test("reads the finance pack from the day.json it is given", async () => {
    writeFileSync(
      join(folder, "day.json"),
      JSON.stringify({ adminPack: "~/{date} pack.json" }),
    );
    writeFileSync(
      join(folder, "2026-12-11 pack.json"),
      JSON.stringify({ date: "2026-12-11" }),
    );
    const answer = await tools(false).admin_pack?.({});
    expect(answer?.content[0]?.text).toBe('{"found": "a pack"}');
  });

  test("a relay refuses triage", async () => {
    const answer = await tools(true).commander_triage?.({});
    expect(answer?.content[0]?.text).toBe(
      "triage needs the dashboard host on a Mac, with the task database",
    );
  });
});
