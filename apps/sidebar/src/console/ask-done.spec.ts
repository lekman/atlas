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

  it("lists the ids of the tasks that wait, as the day report names them", () => {
    expect([...AskDone.taskIds([row(taskAsk), row(question)])]).toEqual([
      "01aa",
    ]);
    expect(AskDone.taskIds(null).size).toBe(0);
  });

  it("finds the ask of a task by its id", () => {
    expect(AskDone.find([row(question), row(taskAsk)], "01aa")).toBe(taskAsk);
    expect(AskDone.find([row(question)], "01aa")).toBeNull();
    expect(AskDone.find(null, "01aa")).toBeNull();
  });

  it("gives Radar the asks' task ids, Done by task id, and the task being completed", async () => {
    const done: WaitingItem[] = [];
    const radar = AskDone.radar([row(taskAsk), row(question)], {
      done: async (item) => void done.push(item),
      pending: "db:01aa",
    });
    expect([...radar.asks]).toEqual(["01aa"]);
    expect(radar.completing).toBe("01aa");
    radar.onDoneTask("01aa");
    radar.onDoneTask("other");
    expect(done).toEqual([taskAsk]);
    const idle = AskDone.radar(null, { done: async () => {}, pending: null });
    expect(idle.completing).toBeNull();
  });

  it("shows an ask again when its Done failed to queue, with the reason", () => {
    const sent = new Map([
      ["db:01aa", "2026-10-19T08:00:00.000Z"],
      ["db:02bb", "2026-10-19T08:00:00.000Z"],
    ]);
    const failed = {
      id: "r1",
      ref: "db:01aa",
      action: "done" as const,
      state: "failed" as const,
      requestedAt: "2026-10-19T08:00:01.000Z",
      summary:
        "Not sent: allow the Cloudflare connector for this page, then try again.",
    };
    const settled = AskDone.settled(sent, (ref) =>
      ref === "db:01aa" ? failed : null,
    );
    expect([...settled.hidden]).toEqual(["db:02bb"]);
    expect(settled.failure).toBe(failed.summary);
  });

  it("keeps an ask hidden when its ref's failed request is older than the Done", () => {
    const settled = AskDone.settled(
      new Map([["db:01aa", "2026-10-19T08:00:00.000Z"]]),
      () => ({
        id: "r0",
        ref: "db:01aa",
        action: "done",
        state: "failed",
        requestedAt: "2026-10-18T08:00:00.000Z",
      }),
    );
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
