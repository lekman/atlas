import { describe, expect, test } from "bun:test";
import type { AgentQuestion } from "@atlas/core";

import { toQuestion, toRow } from "./question-rows";

const question: AgentQuestion = {
  id: "q-1",
  classification: "internal",
  boundary: "home",
  clientId: "halcyon",
  title: "Which region?",
  cardOnly: false,
  questions: [{ question: "Which region?", options: [{ label: "West" }] }],
  session: { address: "builder", account: "a", host: "studio" },
  state: "open",
  askedAt: "2026-03-12T09:00:00.000Z",
} as AgentQuestion;

describe("question rows", () => {
  test("a question survives a trip through a row", () => {
    const row = toRow(question);
    expect(row.sessionAddress).toBe("builder");
    expect(row.taskId).toBeNull();
    expect(toQuestion(row as Parameters<typeof toQuestion>[0])).toEqual(
      question,
    );
  });
});
