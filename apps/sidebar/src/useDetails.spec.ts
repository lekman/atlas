import { describe, expect, it } from "bun:test";
import type { WorkItem } from "@atlas/ui/sidebar";

import { fakeRuntime, probe } from "./console/tests/probe";
import { readDetailsIndex, useDetails } from "./useDetails";

const task: WorkItem = {
  ref: "tasks/42",
  title: "Depot alerts",
  customer: "halcyon",
  details: "Tasks/Depot alerts.md",
};

describe("readDetailsIndex", () => {
  it("reads an index with items, and null for anything else", () => {
    const index = { items: { "tasks-depot-alerts": "t1" }, updatedAt: "t2" };
    expect(readDetailsIndex(index)).toEqual(index);
    expect(readDetailsIndex({ items: "none" })).toBeNull();
    expect(readDetailsIndex(null)).toBeNull();
  });
});

describe("useDetails", () => {
  it("is loading before the page is read, and with no task", () => {
    const { runtime } = fakeRuntime();
    expect(probe(() => useDetails(runtime, task, {}))).toEqual({
      state: "loading",
    });
    expect(probe(() => useDetails(runtime, null, {}))).toEqual({
      state: "loading",
    });
  });
});
