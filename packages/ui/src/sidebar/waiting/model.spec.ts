import { describe, expect, it } from "bun:test";

import { askKey, askText, failedSources, isWaitingDoc } from "./model";

describe("waiting model", () => {
  it("keys a task's answer by its ref, any other ask by its kind and id", () => {
    expect(askKey({ kind: "task", ref: "db:42" })).toBe("db:42");
    expect(askKey({ kind: "question", id: "q-1" })).toBe("ask:question:q-1");
    expect(askKey({ kind: "question" })).toBeNull();
  });

  it("names the sources that failed", () => {
    expect(failedSources(["atlas: timed out", "tasks: refused"])).toEqual([
      "atlas",
      "tasks",
    ]);
  });

  it("accepts a document with items, and an old or stale flag on them", () => {
    expect(
      isWaitingDoc({ items: [{ kind: "task", stale: true, act: true }] }),
    ).toBe(true);
    expect(isWaitingDoc({ nope: true })).toBe(false);
  });

  it("shows a task's title when its ask is only the operator's name", () => {
    expect(
      askText({ kind: "task", ask: "Robin", title: "sign the lease" }, "Robin")
        .ask,
    ).toBe("Sign the lease");
    expect(
      askText({ kind: "task", ask: "Robin: which depot?" }, "Robin").ask,
    ).toBe("Which depot?");
  });
});
