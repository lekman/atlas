import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  stopWatching,
  watchFolder,
  type Watching,
} from "./github-reader-watch";

let directory: string;
const watching: Watching = {};
afterEach(() => {
  stopWatching(watching);
  rmSync(directory, { recursive: true, force: true });
});

describe("watchFolder", () => {
  test("polls soon after a change in the folder", async () => {
    directory = mkdtempSync(join(tmpdir(), "atlas-github-watch-"));
    let polls = 0;
    watchFolder(watching, directory, () => {
      polls += 1;
    });
    writeFileSync(join(directory, "registry.json"), "{}");
    // Waits for the poll rather than for a time, which a busy machine can miss; the test's own limit ends it.
    while (polls === 0) await Bun.sleep(5);
    expect(polls).toBe(1);
  });

  test("leaves the timer to poll when the folder cannot be watched", () => {
    directory = mkdtempSync(join(tmpdir(), "atlas-github-watch-"));
    watchFolder(watching, join(directory, "missing"), () => undefined);
    expect(watching.watcher).toBeUndefined();
  });

  test("stops the watcher and any read it scheduled", async () => {
    directory = mkdtempSync(join(tmpdir(), "atlas-github-watch-"));
    let polls = 0;
    watchFolder(watching, directory, () => {
      polls += 1;
    });
    // The read a change in the folder schedules, set without waiting for one.
    watching.soon = setTimeout(() => {
      polls += 1;
    }, 250);
    stopWatching(watching);
    await Bun.sleep(400);
    expect(polls).toBe(0);
    expect(watching).toEqual({ watcher: undefined, soon: undefined });
  });
});
