import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { createQuestionService } from "./agent-questions";
import { openDatabase } from "./database";
import { getQuestion, listQuestions } from "./question-read";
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

describe("reading questions", () => {
  test("gets one by id, or nothing", () => {
    const database = asked();
    expect(getQuestion(database, "q-1")?.title).toBeDefined();
    expect(getQuestion(database, "q-2")).toBeUndefined();
  });

  test("lists by state and hides clients the caller may not see", () => {
    const database = asked();
    expect(listQuestions(database, ["open"], () => true)).toHaveLength(1);
    expect(listQuestions(database, ["answered"], () => true)).toHaveLength(0);
    expect(listQuestions(database, undefined, () => false)).toHaveLength(0);
  });
});
