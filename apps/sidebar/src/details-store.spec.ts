import { describe, expect, it } from "bun:test";

import { fakeRuntime } from "./console/tests/probe";
import { DetailsStore } from "./details-store";

const page = {
  path: "Tasks/Depot alerts.md",
  title: "Depot alerts",
  md: "# Depot alerts",
  modifiedAt: "2026-10-22T08:00:00Z",
};
const now = new Date("2026-10-22T09:00:00Z");

describe("DetailsStore", () => {
  it("stores a changed page and notes it in the index", async () => {
    const { runtime, fake } = fakeRuntime();
    const index: Record<string, string> = {};
    await DetailsStore.store(runtime, page, index, now);
    expect(fake.docs.get("details/tasks-depot-alerts")).toMatchObject({
      title: "Depot alerts",
      copiedAt: "2026-10-22T09:00:00.000Z",
    });
    expect(fake.docs.get("board/details")).toEqual({
      items: { "tasks-depot-alerts": page.modifiedAt },
      updatedAt: "2026-10-22T09:00:00.000Z",
    });
  });

  it("stores nothing when the index already has this change", async () => {
    const { runtime, fake } = fakeRuntime();
    await DetailsStore.store(
      runtime,
      page,
      { "tasks-depot-alerts": page.modifiedAt },
      now,
    );
    expect(fake.docs.size).toBe(0);
  });

  it("reads a page live, and null for an answer that is not one", async () => {
    const live = fakeRuntime({
      "host:dashboard/details_read": () => ({ structuredContent: page }),
    });
    expect(await DetailsStore.read(live.runtime, page.path)).toMatchObject({
      title: "Depot alerts",
    });
    const odd = fakeRuntime({
      "host:dashboard/details_read": () => ({ structuredContent: {} }),
    });
    expect(await DetailsStore.read(odd.runtime, page.path)).toBeNull();
  });
});
