import { findBrokenReferences } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import { describe, expect, test } from "bun:test";

import { mergeTasks, TaskMerge } from "./merge-tasks";
import { mapTaskRows } from "./rows/map-task-rows";
import { itemRow, taskRows } from "./test/invented-rows";

describe("TaskMerge", () => {
  test("lays the source over SQLite and gives a consistent dataset", () => {
    const tasks = mapTaskRows(
      taskRows({
        items: [
          itemRow({ claim_by: "tracking", claim_at: "2026-10-24T10:00:00Z" }),
          itemRow({ id: "rate-limits", claim_by: "night-shift" }),
        ],
      }),
    );
    const merged = TaskMerge.merge(sampleDataset, tasks);
    expect(findBrokenReferences(merged.dataset)).toEqual([]);
    expect(
      merged.dataset.agents.find((agent) => agent.id === "tracking")?.workingOn,
    ).toEqual(["webhooks"]);
    expect(merged.unknownClaimers).toEqual({
      count: 1,
      names: ["night-shift"],
    });
    expect(mergeTasks(sampleDataset, tasks)).toEqual(merged);
  });

  test("with nothing from the source, SQLite comes through", () => {
    const merged = TaskMerge.merge(sampleDataset, {
      clients: [],
      workstreams: [],
      items: [],
      claims: [],
      skipped: 0,
    });
    expect(merged.dataset.items).toEqual(sampleDataset.items);
    expect(merged.dangling).toBe(0);
  });
});
