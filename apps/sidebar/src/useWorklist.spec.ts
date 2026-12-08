import { describe, expect, it, spyOn } from "bun:test";
import type { Runtime } from "@atlas/runtime";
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

  it("logs a worklist it could not store, and still shows it", async () => {
    const { runtime } = fakeRuntime();
    const refusing = Object.assign(Object.create(runtime) as Runtime, {
      write: () => Promise.reject(new Error("store refused")),
    });
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      probe(() => useWorklist(refusing, now)).apply({ items: [] });
      await settle();
      expect(String(warn.mock.calls[0]?.[0])).toContain("board/tasks");
    } finally {
      warn.mockRestore();
    }
  });
});
