import { describe, expect, it } from "bun:test";
import type { WorklistDoc } from "@atlas/ui/sidebar";

import {
  defineSidebarConfig,
  fakeRuntime,
  probe,
  settle,
} from "./console/tests/probe";

defineSidebarConfig();
const { useWorklist } = await import("./useWorklist");

const now = new Date(2026, 9, 22, 9);

describe("useWorklist", () => {
  it("is pending with no worklist before any answer", () => {
    const { runtime } = fakeRuntime();
    const worklist = probe(() => useWorklist(runtime, now));
    expect(worklist.pending).toBe(true);
    expect(worklist.doc).toBeNull();
    expect(worklist.liveAt).toBeNull();
  });

  it("stores a worklist an action answered with, for other devices", async () => {
    const { runtime, fake } = fakeRuntime();
    const doc: WorklistDoc = { items: [] };
    probe(() => useWorklist(runtime, now)).apply(doc);
    await settle();
    expect(fake.docs.get("board/tasks")).toEqual(doc);
  });
});
