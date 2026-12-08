import { describe, expect, it } from "bun:test";
import type { WorkItem } from "@atlas/ui/sidebar";

import { fakeRuntime, probe } from "./console/tests/probe";
import { searchable, usePullRequests } from "./usePullRequests";

const task: WorkItem = {
  ref: "tasks/42",
  title: "Depot alerts",
  customer: "halcyon",
  key: "OPS-42",
};

describe("usePullRequests", () => {
  it("is loading for a task it can search for, before the first answer", () => {
    const { runtime } = fakeRuntime();
    const pulls = probe(() => usePullRequests(runtime, task));
    expect(pulls.loading).toBe(true);
    expect(pulls.doc).toBeNull();
    expect(pulls.copy).toBe(false);
  });

  it("is not loading with no task, or one with nothing to search by", () => {
    const { runtime } = fakeRuntime();
    expect(probe(() => usePullRequests(runtime, null)).loading).toBe(false);
    const bare = { ...task, key: undefined };
    expect(searchable(bare)).toBe(false);
    expect(probe(() => usePullRequests(runtime, bare)).loading).toBe(false);
  });
});
