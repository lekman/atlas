import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import { appendEvent, seedDataset } from "./store";
import { listEvents, listRecentEvents } from "./store-events";

/** A database with three events in its log. */
function logged() {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  for (const key of ["a", "b", "c"])
    appendEvent(database, {
      type: "status-change",
      agentId: sampleDataset.agents[0]?.id ?? "",
      to: "idle",
      text: key,
    });
  return database;
}

describe("the event log", () => {
  test("lists events after a sequence, oldest first", () => {
    expect(listEvents(logged(), 1).map((stored) => stored.sequence)).toEqual([
      2, 3,
    ]);
  });

  test("lists the newest events first, up to a limit", () => {
    expect(
      listRecentEvents(logged(), 2).map((stored) => stored.sequence),
    ).toEqual([3, 2]);
  });
});
