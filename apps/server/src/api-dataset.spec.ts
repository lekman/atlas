import type { Dataset } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import { beforeEach, describe, expect, test } from "bun:test";

import { createAgentActivity } from "./agent-activity";
import { mergedNow, servedDataset, taskOverlay } from "./api-dataset";
import { openDatabase, type AtlasDatabase } from "./database";
import type { IdleWatcher } from "./idle-with-work";
import { seedDataset } from "./store";
import { noTaskSource, type TaskCache } from "./task-cache";

/** A task cache that has not had a good read. */
const unread: TaskCache = {
  current: () => undefined,
  refresh: async () => false,
  readItemLog: async () => [],
  subscribe: () => () => undefined,
  health: () => noTaskSource,
  start: () => undefined,
  stop: () => undefined,
};

let database: AtlasDatabase;

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
});

describe("taskOverlay and mergedNow", () => {
  test("there is no overlay and no merge without a task source", () => {
    expect(taskOverlay()).toBeUndefined();
    expect(mergedNow(database)).toBeUndefined();
  });

  test("before a good read the overlay keeps the dataset and there is no merge", () => {
    expect(taskOverlay(unread)?.(sampleDataset)).toBe(sampleDataset);
    expect(mergedNow(database, unread)).toBeUndefined();
  });
});

describe("servedDataset", () => {
  test("with no layers it is the dataset as stored", () => {
    const served = servedDataset(sampleDataset, {
      fakeDevelopment: false,
      activity: createAgentActivity(),
    });
    expect(served).toEqual(sampleDataset);
  });

  test("lays the idle watcher's notes over the dataset", () => {
    const noted: Dataset = {
      ...sampleDataset,
      agents: sampleDataset.agents.map((agent) => ({
        ...agent,
        note: "Idle with open work",
      })),
    };
    const idle = { overlay: () => noted } as unknown as IdleWatcher;
    const served = servedDataset(sampleDataset, {
      fakeDevelopment: false,
      idle,
      activity: createAgentActivity(),
    });
    expect(served.agents[0]?.note).toBe("Idle with open work");
  });
});
