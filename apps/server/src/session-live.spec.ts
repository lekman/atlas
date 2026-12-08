import type { UsageLimit } from "@atlas/collector";
import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readFolders } from "./session-live";
import { sessionFile } from "./tests/session-fixtures";

const at = new Date("2026-10-24T09:00:00Z");

function folder(root: string, name: string, pids: number[]): string {
  const path = join(root, name);
  mkdirSync(path);
  for (const pid of pids)
    writeFileSync(
      join(path, `${pid}.json`),
      sessionFile(pid, `s-${pid}`, "idle"),
    );
  return path;
}

describe("readFolders", () => {
  test("reads each folder, counts a process once, and names its account", () => {
    const root = mkdtempSync(join(tmpdir(), "atlas-live-"));
    const read = readFolders(
      [
        {
          account: "first",
          sessions: folder(root, "a", [11, 12]),
          projects: null,
        },
        {
          account: "second",
          sessions: folder(root, "b", [12, 13]),
          projects: null,
        },
      ],
      () => true,
      () => null,
      at,
    );
    expect(read.files).toBe(4);
    expect(read.parsed).toBe(4);
    expect(read.error).toBeNull();
    // A folder lists its files in the file system's order, which differs between machines.
    const byPid = [...read.live].sort((x, y) => x.pid - y.pid);
    expect(byPid.map((each) => [each.pid, each.account])).toEqual([
      [11, "first"],
      [12, "first"],
      [13, "second"],
    ]);
  });

  test("keeps a usage limit only while it holds", () => {
    const root = mkdtempSync(join(tmpdir(), "atlas-live-"));
    const sessions = folder(root, "a", [11]);
    const limit = (resetsAt: string): UsageLimit => ({
      kind: "weekly",
      at: "2026-10-24T08:00:00Z",
      resetsAt,
    });
    const holding = readFolders(
      [{ account: null, sessions, projects: root }],
      () => true,
      () => limit("2026-10-25T18:00:00.000Z"),
      at,
    );
    expect(holding.live[0]?.usageLimit).not.toBeNull();
    const passed = readFolders(
      [{ account: null, sessions, projects: root }],
      () => true,
      () => limit("2026-10-24T08:30:00.000Z"),
      at,
    );
    expect(passed.live[0]?.usageLimit).toBeNull();
  });

  test("gives the first folder's problem", () => {
    const read = readFolders(
      [
        {
          account: null,
          sessions: join(tmpdir(), "atlas-none"),
          projects: null,
        },
      ],
      () => true,
      () => null,
      at,
    );
    expect(read.error).toBe("the sessions folder cannot be read");
  });
});
