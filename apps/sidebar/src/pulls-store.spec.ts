import { describe, expect, it } from "bun:test";
import type { WorkItem } from "@atlas/ui/sidebar";

import { fakeRuntime, settle } from "./console/tests/probe";
import { PullsStore } from "./pulls-store";

const task = (fields: Partial<WorkItem> = {}): WorkItem => ({
  ref: "tasks/42",
  title: "Depot alerts",
  customer: "halcyon",
  key: "OPS-42",
  ...fields,
});

const pull = {
  repo: "atlas-demo/depot",
  number: 7,
  title: "Fire each depot alert once",
  url: "https://github.com/atlas-demo/depot/pull/7",
  state: "open",
};

describe("PullsStore", () => {
  it("searches by the tracker key or the linked pull requests", () => {
    expect(PullsStore.searchable(task())).toBe(true);
    expect(PullsStore.searchable(task({ key: undefined }))).toBe(false);
    expect(
      PullsStore.searchable(task({ key: undefined, pullRequests: ["x#1"] })),
    ).toBe(true);
  });

  it("reads live and stores the answer for other devices", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/task_prs": () => ({
        structuredContent: { prs: [pull], fetchedAt: "t1" },
      }),
    });
    const got = await PullsStore.load(runtime, task());
    await settle();
    expect(got?.copy).toBe(false);
    expect(got?.doc.prs).toHaveLength(1);
    expect(fake.docs.get(PullsStore.key(task()))).toMatchObject({
      ref: "tasks/42",
      fetchedAt: "t1",
    });
  });

  it("gives the stored copy when the local server is not there", async () => {
    const { runtime } = fakeRuntime(
      {},
      { "prs/tasks-42": { ref: "tasks/42", prs: [pull], fetchedAt: "t0" } },
    );
    const got = await PullsStore.load(runtime, task());
    expect(got?.copy).toBe(true);
    expect(got?.doc.fetchedAt).toBe("t0");
  });

  it("gives nothing for a task with nothing to search by", async () => {
    const { runtime } = fakeRuntime();
    expect(await PullsStore.load(runtime, task({ key: undefined }))).toBeNull();
  });
});
