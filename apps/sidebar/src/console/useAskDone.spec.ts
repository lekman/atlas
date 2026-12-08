import { describe, expect, it } from "bun:test";

import { defineSidebarConfig, probe } from "./tests/probe";
import { stubActions } from "./tests/stubs";

defineSidebarConfig();
const { useAskDone } = await import("./useAskDone");

const NO_REQUESTS = { latest: () => null };

describe("useAskDone", () => {
  it("starts with nothing done, pending or failed", () => {
    const state = probe(() => useAskDone(stubActions(), NO_REQUESTS));
    expect(state.finished.size).toBe(0);
    expect(state.pending).toBeNull();
    expect(state.error).toBeNull();
  });

  it("completes a task ask's own task, the way Done on a task does", async () => {
    const actions = stubActions();
    const state = probe(() => useAskDone(actions, NO_REQUESTS));
    await state.done({
      kind: "task",
      ref: "db:01aa",
      customer: "kestrel",
      title: "Send the depot invites",
    });
    expect(actions.did).toEqual(["task_done db:01aa"]);
  });

  it("runs one Done at a time, so a second press while one runs sends nothing", async () => {
    const actions = stubActions();
    const state = probe(() => useAskDone(actions, NO_REQUESTS));
    const ask = { kind: "task" as const, ref: "db:01aa", customer: "kestrel" };
    await Promise.all([
      state.done(ask),
      state.done({ ...ask, ref: "db:02bb" }),
    ]);
    expect(actions.did).toEqual(["task_done db:01aa"]);
  });

  it("changes nothing for an ask that is not a task", async () => {
    const actions = stubActions();
    const state = probe(() => useAskDone(actions, NO_REQUESTS));
    await state.done({ kind: "question", id: "q1", ask: "Which day?" });
    await state.done({ kind: "task", ref: "kestrel:12" });
    expect(actions.did).toEqual([]);
  });
});
