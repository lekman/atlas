import { describe, expect, it } from "bun:test";
import type { WaitingItem } from "@atlas/ui/sidebar";

import { AskDone } from "./ask-done";
import type { BeamRow } from "./beam-rows";

const taskAsk: WaitingItem = {
  kind: "task",
  ref: "db:01aa",
  customer: "kestrel",
  title: "Send the depot invites",
  ask: "Alex to send the depot invites",
};
const question: WaitingItem = { kind: "question", id: "q1", ask: "Which day?" };
const row = (item: WaitingItem): BeamRow => ({ item, client: "kestrel" });

describe("AskDone", () => {
  it("completes a task database ask's own task", () => {
    expect(AskDone.task(taskAsk)).toEqual({
      ref: "db:01aa",
      title: "Send the depot invites",
      customer: "kestrel",
    });
  });

  it("has no task for a question, or for a task outside the task database", () => {
    expect(AskDone.task(question)).toBeNull();
    expect(AskDone.task({ ...taskAsk, ref: "kestrel:12" })).toBeNull();
    expect(AskDone.task({ ...taskAsk, ref: undefined })).toBeNull();
  });

  it("falls back to the ask's words when the task has no title", () => {
    expect(AskDone.task({ ...taskAsk, title: undefined })?.title).toBe(
      "Alex to send the depot invites",
    );
  });

  const request = (
    ref: string,
    action: "done" | "answer",
    requestedAt: string,
  ) => ({
    id: `${action}-${ref}`,
    ref,
    action,
    state: "failed" as const,
    requestedAt,
    summary: `Not sent: ${action}.`,
  });
  const pressed = "2026-10-19T08:00:00.000Z";
  const after = "2026-10-19T08:00:01.000Z";

  it("shows an ask again when its Done failed to queue, with the reason", () => {
    const sent = new Map([
      ["db:01aa", pressed],
      ["db:02bb", pressed],
    ]);
    const settled = AskDone.settled(sent, [request("db:01aa", "done", after)]);
    expect([...settled.hidden]).toEqual(["db:02bb"]);
    expect(settled.failure).toBe("Not sent: done.");
  });

  it("keeps a failed Done showing when a later answer to the same ask fails too", () => {
    const settled = AskDone.settled(new Map([["db:01aa", pressed]]), [
      request("db:01aa", "done", after),
      request("db:01aa", "answer", "2026-10-19T08:05:00.000Z"),
    ]);
    expect(settled.hidden.size).toBe(0);
    expect(settled.failure).toBe("Not sent: done.");
  });

  it("keeps an ask hidden when the only failed Done is older than the press", () => {
    const settled = AskDone.settled(new Map([["db:01aa", pressed]]), [
      request("db:01aa", "done", "2026-10-18T08:00:00.000Z"),
    ]);
    expect([...settled.hidden]).toEqual(["db:01aa"]);
    expect(settled.failure).toBeNull();
  });

  it("leaves out the asks marked done here, and keeps the rest", () => {
    const rows = [row(taskAsk), row(question)];
    expect(AskDone.open(rows, new Set(["db:01aa"]))).toEqual([row(question)]);
    expect(AskDone.open(rows, new Set())).toBe(rows);
    expect(AskDone.open(null, new Set(["db:01aa"]))).toBeNull();
  });
});

describe("AskDone lists", () => {
  const row = (item: WaitingItem): BeamRow => ({ item, client: null });
  const rows = [
    row({ kind: "task", ref: "db:1", ask: "Sign the cut-over" }),
    row({ kind: "atlas", id: "q-1", ref: "db:2", ask: "Which region?" }),
    row({ kind: "atlas", id: "q-2", ask: "No task" }),
    row({ kind: "herdr", id: "laptop/t2", ask: "Approve?" }),
  ];

  it("keeps the asks that are tasks as work", () => {
    expect(AskDone.tasks(rows).map((t) => t.ref)).toEqual(["db:1"]);
    expect(AskDone.tasks(null)).toEqual([]);
  });

  it("names the tasks a question waits on, for their cards", () => {
    expect(AskDone.answering(rows)).toEqual(["db:2"]);
    expect(AskDone.answering(null)).toEqual([]);
  });
});
