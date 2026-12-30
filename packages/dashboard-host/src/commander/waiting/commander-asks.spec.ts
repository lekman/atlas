import { describe, expect, test } from "bun:test";
import { CommanderAsks } from "./commander-asks";
import { WaitingRules } from "./waiting-rules";

describe("CommanderAsks.answered", () => {
  test("keeps the latest day of each answer to a task", () => {
    const got = CommanderAsks.answered([
      { action: "answer", ref: "db:t-1", requestedAt: "2026-12-09T10:00:00Z" },
      { action: "answer", ref: "db:t-1", updatedAt: "2026-12-10T10:00:00Z" },
      { action: "answer", ref: "db:t-1", requestedAt: "2026-12-08T10:00:00Z" },
      { action: "answer", ref: "ask:commander:x", requestedAt: "2026-12-10" },
      { action: "status", ref: "db:t-2", requestedAt: "2026-12-10" },
      "text",
    ]);
    expect([...got]).toEqual([["db:t-1", "2026-12-10"]]);
  });
});

describe("CommanderAsks.answered by ask", () => {
  test("keeps an answer under the task and the ask's words, so a new ask is not answered", () => {
    const got = CommanderAsks.answered([
      {
        action: "answer",
        ref: "db:t-1",
        ask: { kind: "task", ask: "Tobias:  which depot?" },
        requestedAt: "2026-12-10T10:00:00Z",
      },
    ]);
    expect(got.get(CommanderAsks.key("db:t-1", "Tobias: which depot?"))).toBe(
      "2026-12-10",
    );
    expect(got.get(CommanderAsks.key("db:t-1", "Tobias: which van?"))).toBe(
      undefined,
    );
    expect(got.get("db:t-1")).toBe(undefined);
  });
});

describe("CommanderAsks.requests", () => {
  const request = (state: string, summary: string) => ({
    id: `dash-${state}-0000`,
    state,
    summary,
    worker: "scout",
    updatedAt: "2026-12-10T10:00:00Z",
    options: null,
  });

  test("lists asked requests, and waiting ones that put Tobias next to act", () => {
    const got = CommanderAsks.requests(
      [
        request("asked", "Which depot for Kestrel Freight?"),
        request("waiting", "Blocked: Tobias to name the owner"),
        request("waiting", "Waiting on the build"),
        request("done", "Tobias: done"),
      ],
      [],
    );
    expect(got).toEqual([
      {
        kind: "commander",
        id: "dash-asked-0000",
        worker: "scout",
        ask: "Which depot for Kestrel Freight?",
        since: "2026-12-10",
      },
      {
        kind: "commander",
        id: "dash-waiting-0000",
        worker: "scout",
        ask: "Blocked: Tobias to name the owner",
        since: "2026-12-10",
      },
    ]);
  });

  test("leaves out a request that repeats a task's question, and keeps options", () => {
    const asked = [
      WaitingRules.words(
        "Tobias: which support system should Halcyon Labs use?",
      ),
    ];
    const repeat = request(
      "asked",
      "Blocked: Tobias to choose Halcyon's support system",
    );
    const fresh = {
      ...request("asked", "Pick a depot"),
      options: [{ label: "North" }],
    };
    expect(CommanderAsks.requests([repeat, fresh], asked)).toEqual([
      {
        kind: "commander",
        id: "dash-asked-0000",
        worker: "scout",
        ask: "Pick a depot",
        since: "2026-12-10",
        options: [{ label: "North" }],
      },
    ]);
  });
});

describe("CommanderAsks.questions", () => {
  test("gives Commander's own questions, with Commander as the worker when none is named", () => {
    const got = CommanderAsks.questions([
      {
        id: "c-1",
        question: " Restart  the  relay? ",
        askedAt: "2026-12-10T10:00:00Z",
        options: [{ label: "Yes" }],
      },
      { id: "c-2", question: "", worker: "scout" },
      "text",
    ]);
    expect(got).toEqual([
      {
        kind: "question",
        id: "c-1",
        worker: "Commander",
        ask: "Restart the relay?",
        since: "2026-12-10",
        options: [{ label: "Yes" }],
      },
    ]);
    expect(CommanderAsks.questions(null)).toEqual([]);
  });
});
