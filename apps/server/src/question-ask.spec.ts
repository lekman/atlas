import { describe, expect, test } from "bun:test";
import type { AgentQuestionInput } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { openDatabase } from "./database";
import { askQuestion, buildQuestion, questionId } from "./question-ask";
import { getQuestion } from "./question-read";
import { seedDataset } from "./store";

const asked: AgentQuestionInput = {
  session: { address: "halcyon-builder", account: "ultra-a", host: "studio" },
  clientId: "halcyon",
  taskId: "cut-over",
  questions: [
    {
      question: "Which region?",
      options: [{ label: "West" }, { label: "North" }],
    },
  ],
};
const at = new Date("2026-03-12T09:00:00.000Z");

describe("asking a question", () => {
  test("an id starts with q- and the time in base 36", () => {
    expect(questionId(at)).toMatch(
      new RegExp(`^q-${at.getTime().toString(36)}-[0-9a-z]{8}$`),
    );
  });

  test("builds the question and its signal event", () => {
    const { change, event } = buildQuestion(
      asked,
      sampleDataset,
      () => true,
      at,
      "q-1",
    );
    expect("question" in change && change.question.id).toBe("q-1");
    expect(event).toMatchObject({ type: "signal", key: "claude:question:q-1" });
  });

  test("refuses a client the caller may not see", () => {
    const { change, event } = buildQuestion(
      asked,
      sampleDataset,
      () => false,
      at,
      "q-1",
    );
    expect(change).toEqual({
      refusal: { reason: "missing", message: "no client halcyon" },
    });
    expect(event).toBeUndefined();
  });
});

describe("storing an asked question", () => {
  test("writes the row and records the signal in one go", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const recorded: unknown[] = [];
    const change = askQuestion(
      database,
      (event) => recorded.push(event),
      at,
      "q-1",
      asked,
      sampleDataset,
      () => true,
    );
    expect("question" in change).toBe(true);
    expect(recorded).toHaveLength(1);
    expect(getQuestion(database, "q-1")?.state).toBe("open");
  });
});
