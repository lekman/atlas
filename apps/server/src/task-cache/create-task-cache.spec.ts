import { describe, expect, test } from "bun:test";

import type { TaskRecords, TaskSource } from "../task-source";
import { createTaskCache, TaskCaches } from "./create-task-cache";

const empty: TaskRecords = {
  clients: [],
  workstreams: [],
  items: [],
  claims: [],
  skipped: 0,
};

/** A source that answers from memory, or fails when told to. */
function memorySource(records: TaskRecords) {
  const state = { records, failure: undefined as Error | undefined };
  const source: TaskSource = {
    async read() {
      if (state.failure) throw state.failure;
      return state.records;
    },
    readItemLog: async () => [
      { at: "2026-10-24T09:12:00.000Z", status: "doing", note: "" },
    ],
  };
  return { source, state };
}

describe("TaskCaches", () => {
  test("a changed read tells listeners once; the same read again does not", async () => {
    const { source } = memorySource(empty);
    const lines: string[] = [];
    const cache = createTaskCache({
      source,
      pollSeconds: 30,
      log: (line) => lines.push(line),
      now: () => new Date("2026-10-24T10:00:00Z"),
    });
    let told = 0;
    cache.subscribe(() => told++);
    expect(await cache.refresh()).toBe(true);
    expect(await cache.refresh()).toBe(false);
    expect(told).toBe(1);
    expect(cache.health()).toMatchObject({
      ok: true,
      lastRefresh: "2026-10-24T10:00:00.000Z",
    });
    expect(lines).toHaveLength(1);
  });

  test("a failed read keeps the last good one and logs once", async () => {
    const { source, state } = memorySource(empty);
    const lines: string[] = [];
    const cache = TaskCaches.create({
      source,
      pollSeconds: 30,
      log: (line) => lines.push(line),
    });
    await cache.refresh();
    state.failure = Object.assign(new Error("secret"), {
      code: "ECONNREFUSED",
    });
    await cache.refresh();
    await cache.refresh();
    expect(cache.current()).toBe(empty);
    expect(cache.health().ok).toBe(false);
    expect(lines.at(-1)).toContain("ECONNREFUSED");
    expect(lines.join("\n")).not.toContain("secret");
    expect(lines).toHaveLength(2);
  });

  test("serves an item's log only for an item the last read held", async () => {
    const { source } = memorySource(empty);
    const cache = createTaskCache({
      source,
      pollSeconds: 30,
      log: () => undefined,
    });
    await cache.refresh();
    expect(await cache.readItemLog("webhooks")).toEqual([]);
    expect(TaskCaches.health(undefined, null, false)).toMatchObject({
      clients: 0,
      ok: false,
    });
  });
});
