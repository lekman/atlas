import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./console/tests/probe";
import { SyncAnswers, useSync } from "./useSync";

describe("SyncAnswers", () => {
  it("stores each document newer than the stored copy, and says when it finished", () => {
    const stored: string[] = [];
    const outcome = SyncAnswers.apply(
      {
        events: { ok: true, doc: { syncedAt: "2026-10-22T09:00:00Z" } },
        jira: { ok: true, doc: { syncedAt: "2026-10-22T08:00:00Z" } },
      },
      { events: "2026-10-22T08:30:00Z", jira: "2026-10-22T08:30:00Z" },
      42,
      (name) => stored.push(name),
    );
    expect(stored).toEqual(["events"]);
    expect(outcome).toEqual({ done: 42 });
  });

  it("names each part that failed or did not answer", () => {
    const outcome = SyncAnswers.apply(
      { events: { ok: false, error: "feed refused" } },
      {},
      42,
      () => undefined,
    );
    expect(outcome).toEqual({
      error: "events: feed refused; jira: no answer",
    });
  });
});

describe("useSync", () => {
  it("has no outcome before the first sync", () => {
    const { runtime } = fakeRuntime();
    expect(probe(() => useSync(runtime, {}))).toBeNull();
  });
});
