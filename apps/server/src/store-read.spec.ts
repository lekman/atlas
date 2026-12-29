import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import { appendEvent, seedDataset } from "./store";
import { readDataset, readSnapshot } from "./store-read";

describe("reading the dataset", () => {
  test("reads back what was seeded", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    expect(readDataset(database).clients).toHaveLength(
      sampleDataset.clients.length,
    );
  });

  test("lays the overlay over the dataset", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const read = readDataset(database, (dataset) => ({
      ...dataset,
      items: [],
    }));
    expect(read.items).toEqual([]);
  });

  test("a snapshot names the last event it includes", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    expect(readSnapshot(database).sequence).toBe(0);
    appendEvent(database, {
      type: "status-change",
      agentId: sampleDataset.agents[0]?.id ?? "",
      to: "idle",
      text: "done",
    });
    expect(readSnapshot(database).sequence).toBe(1);
  });
});
