import { describe, expect, it } from "bun:test";

import {
  IdleWithWorkSignalEvent,
  QuestionSignalEvent,
  UsageLimitSignalEvent,
} from "./session-signals";

const at = "2026-11-09T12:00:00.000Z";

describe("session signals", () => {
  it("accepts a usage limit with no reset time", () => {
    const limit = {
      type: "signal",
      source: "claude",
      key: "claude:limit:halcyon-builder",
      kind: "usage-limit",
      event: "limit_reached",
      agentId: "halcyon-builder",
      account: null,
      limitKind: "session",
      resetsAt: null,
      client: "halcyon",
      recordIds: ["halcyon-builder"],
      at,
      text: "Usage limit reached",
    } satisfies UsageLimitSignalEvent;
    expect(UsageLimitSignalEvent.safeParse(limit).success).toBe(true);
  });

  it("accepts an idle agent's spell, and refuses another source", () => {
    const idle = {
      type: "signal",
      source: "atlas",
      key: "atlas:idle-with-work:halcyon-builder:2026-11-09T11:26:00.000Z",
      kind: "agent",
      event: "idle_with_work",
      agentId: "halcyon-builder",
      session: "idle",
      minutes: 34,
      taskIds: ["retry-webhooks"],
      client: "halcyon",
      recordIds: ["halcyon-builder", "retry-webhooks"],
      at,
      text: "Idle 34 min with 1 open task",
    } satisfies IdleWithWorkSignalEvent;
    expect(IdleWithWorkSignalEvent.safeParse(idle).success).toBe(true);
    expect(
      IdleWithWorkSignalEvent.safeParse({ ...idle, source: "claude" }).success,
    ).toBe(false);
  });

  it("refuses a question from a session address with capitals", () => {
    const question = {
      type: "signal",
      source: "claude",
      key: "claude:question:q-1",
      kind: "question",
      event: "asked",
      questionId: "q-1",
      session: "halcyon-builder",
      cardOnly: false,
      client: "halcyon",
      recordIds: [],
      at,
      text: "Which retry limit?",
    } satisfies QuestionSignalEvent;
    expect(QuestionSignalEvent.safeParse(question).success).toBe(true);
    expect(
      QuestionSignalEvent.safeParse({ ...question, session: "Builder" })
        .success,
    ).toBe(false);
  });
});
