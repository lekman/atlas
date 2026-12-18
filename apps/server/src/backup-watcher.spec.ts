import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { AtlasEvent } from "@atlas/core";

import { BackupWatcher } from "./backup-watcher";
import { type AtlasDatabase, openDatabase } from "./database";
import { appendEvent } from "./store";

const now = new Date("2026-12-17T12:00:00.000Z");
const good = JSON.stringify({
  snapshotAt: "2026-12-17T11:17:00Z",
  offsiteAt: "2026-12-17T00:17:00Z",
  restoreTestedAt: "2026-12-11T00:17:00Z",
  failures: [],
});
const bad = JSON.stringify({ snapshotAt: "2026-12-10T11:17:00Z" });

function harness(database: AtlasDatabase = openDatabase(":memory:")) {
  const statusFile = join(
    mkdtempSync(join(tmpdir(), "atlas-backup-")),
    "status.json",
  );
  const recorded: AtlasEvent[] = [];
  const lines: string[] = [];
  const watcher = new BackupWatcher({
    database,
    statusFile,
    now: () => now,
    log: (line) => lines.push(line),
  });
  const connect = (into: BackupWatcher) =>
    into.connect({
      record: (event) => {
        recorded.push(event);
        return appendEvent(database, event);
      },
    });
  connect(watcher);
  const write = (text: string) => writeFileSync(statusFile, text);
  const events = () =>
    recorded.map((event) => (event.type === "signal" ? event.event : ""));
  return { database, statusFile, watcher, write, events, lines, connect };
}

describe("BackupWatcher", () => {
  test("raises once when the backup fails, and clears once when it works", () => {
    const { watcher, write, events } = harness();
    write(good);
    watcher.check();
    expect(events()).toEqual([]);
    write(bad);
    watcher.check();
    watcher.check();
    expect(events()).toEqual(["failing"]);
    expect(watcher.digest()).toEqual([
      {
        kind: "backup",
        since: now.toISOString(),
        text: "The Mac mini's backup is failing. Check its status file.",
      },
    ]);
    write(good);
    watcher.check();
    watcher.check();
    expect(events()).toEqual(["failing", "cleared"]);
    expect(watcher.digest()).toEqual([]);
  });

  test("counts a missing status file as failing", () => {
    const { watcher, events } = harness();
    watcher.check();
    expect(events()).toEqual(["failing"]);
  });

  test("does not raise an open spell again after a restart, and still clears it", () => {
    const first = harness();
    first.write(bad);
    first.watcher.check();
    const again = new BackupWatcher({
      database: first.database,
      statusFile: first.statusFile,
      now: () => now,
    });
    first.connect(again);
    again.check();
    expect(first.events()).toEqual(["failing"]);
    expect(again.digest()).toHaveLength(1);
    first.write(good);
    again.check();
    expect(first.events()).toEqual(["failing", "cleared"]);
  });

  test("tries again when a signal could not be recorded, and never throws", () => {
    const { watcher, write, lines } = harness();
    write(bad);
    watcher.connect({
      record: () => {
        throw new Error("disk full");
      },
    });
    expect(() => watcher.check()).not.toThrow();
    expect(watcher.digest()).toEqual([]);
    expect(lines).toEqual(["backup watcher failed on a check (Error)"]);
  });

  test("records nothing before it is connected, and stops its timer", () => {
    const watcher = new BackupWatcher({
      database: openDatabase(":memory:"),
      statusFile: "/nonexistent/status.json",
      now: () => now,
    });
    watcher.start();
    expect(watcher.digest()).toEqual([]);
    watcher.stop();
  });
});
