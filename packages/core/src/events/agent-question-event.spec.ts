import { describe, expect, it } from "bun:test";

import { AgentQuestionEvent } from "./agent-question-event";

const answered = {
  type: "agent-question",
  questionId: "q-1",
  phase: "answered",
  session: "halcyon-builder",
  client: "halcyon",
  recordIds: ["retry-webhooks"],
  text: "Answered",
} as const;

describe("agent question events", () => {
  it("accepts an answer and a delivery", () => {
    expect(AgentQuestionEvent.safeParse(answered).success).toBe(true);
    expect(
      AgentQuestionEvent.safeParse({ ...answered, phase: "delivered" }).success,
    ).toBe(true);
  });

  it("refuses a phase it does not know", () => {
    expect(
      AgentQuestionEvent.safeParse({ ...answered, phase: "asked" }).success,
    ).toBe(false);
  });
});
