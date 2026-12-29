import { describe, expect, test } from "bun:test";
import { answerAgentQuestion } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { createQuestionService } from "./agent-questions";
import { openDatabase } from "./database";
import { getQuestion } from "./question-read";
import { missingQuestion, settleQuestion } from "./question-settle";
import { seedDataset } from "./store";

/** A database holding one open question, asked through the service. */
function asked() {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  createQuestionService({
    database,
    record: () => undefined,
    newId: () => "q-1",
  }).ask(
    {
      session: { address: "builder", account: "a", host: "studio" },
      clientId: "halcyon",
      questions: [{ question: "Which?", options: [{ label: "West" }] }],
    },
    sampleDataset,
    () => true,
  );
  return database;
}

describe("settling a question", () => {
  test("the first settlement wins and the second is refused", () => {
    const database = asked();
    const open = getQuestion(database, "q-1");
    if (!open) throw new Error("no question");
    const change = answerAgentQuestion(
      open,
      { answer: "West", by: "you" },
      new Date(),
    );
    const record = () => undefined;
    expect(settleQuestion(database, record, "q-1", change)).toBe(change);
    expect(getQuestion(database, "q-1")?.state).toBe("answered");
    expect("refusal" in settleQuestion(database, record, "q-1", change)).toBe(
      true,
    );
  });

  test("a missing question is refused as missing", () => {
    expect(missingQuestion("q-9")).toEqual({
      refusal: { reason: "missing", message: "no question q-9" },
    });
  });
});
