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

  it("gives Radar only the asks of clients in its scope", () => {
    const other = { ...taskAsk, ref: "db:02bb", customer: "halcyon" };
    const radar = AskDone.radar(
      [row(taskAsk), { item: other, client: "halcyon" }],
      { done: async () => undefined, pending: null },
      (client) => client === "kestrel",
    );
    expect([...radar.asks]).toEqual(["01aa"]);
    expect(radar.waiting.map((a) => a.id)).toEqual(["01aa"]);
  });

  it("keeps an ask with no client unless Radar is narrowed to one client", () => {
    const loose: BeamRow = {
      item: { ...taskAsk, customer: undefined },
      client: null,
    };
    const state = { done: async () => undefined, pending: null };
    const scope = (picked: string | null) => (client: string) =>
      !picked || client === picked;
    expect([...AskDone.radar([loose], state, scope(null)).asks]).toEqual([
      "01aa",
    ]);
    expect(AskDone.radar([loose], state, scope("kestrel")).asks.size).toBe(0);
  });

  it("names a waiting ask's client by its page key, as given", () => {
    const radar = AskDone.radar(
      [row(taskAsk)],
      { done: async () => undefined, pending: null },
      () => true,
      (client) => `Name of ${client}`,
    );
    expect(radar.askClientName("kestrel")).toBe("Name of kestrel");
  });

  it("lists the asks that are tasks for Radar, with their client and since", () => {
    expect(
      AskDone.waiting([
        row({ ...taskAsk, since: "2026-10-19T08:00:00Z" }),
        row(question),
      ]),
    ).toEqual([
      {
        id: "01aa",
        title: "Send the depot invites",
        client: "kestrel",
        since: "2026-10-19T08:00:00Z",
      },
    ]);
    expect(AskDone.waiting(null)).toEqual([]);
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
    expect(radar.waiting.map((a) => a.id)).toEqual(["01aa"]);
    expect(radar.completing).toBe("01aa");
    radar.onDoneTask("01aa");
    radar.onDoneTask("other");
    expect(done).toEqual([taskAsk]);
    const idle = AskDone.radar(null, {
      done: async () => undefined,
      pending: null,
    });
    expect(idle.completing).toBeNull();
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
