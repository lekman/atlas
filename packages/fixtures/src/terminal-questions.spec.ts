// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";

import {
  sampleAnsweredQuestion,
  samplePendingQuestion,
  sampleQuestionsCall,
  sampleWaitingQuestion,
} from "./terminal-questions";

/** The questions in a call's input. */
const questionsOf = (input: string | undefined) =>
  (JSON.parse(input ?? "{}") as { questions: Array<{ question: string }> })
    .questions;

describe("the sample questions", () => {
  test("give each call an input Claude Code would write", () => {
    for (const steps of [
      samplePendingQuestion,
      sampleAnsweredQuestion,
      sampleQuestionsCall,
    ]) {
      const call = steps.find((s) => s.role === "tool");
      expect(call?.tool).toBe("AskUserQuestion");
      expect(questionsOf(call?.input).length).toBeGreaterThan(0);
    }
  });

  test("leave the pending question with no result", () => {
    expect(samplePendingQuestion.some((s) => s.role === "result")).toBe(false);
  });

  test("answer each question of an answered call by its own words", () => {
    for (const steps of [sampleAnsweredQuestion, sampleQuestionsCall]) {
      const call = steps.find((s) => s.role === "tool");
      const result = steps.find((s) => s.role === "result");
      expect(result?.toolUseId).toBe(call?.toolUseId);
      for (const { question } of questionsOf(call?.input))
        expect(result?.text).toContain(`"${question}"=`);
    }
  });

  test("ask more than one question in the multi-question call", () => {
    const call = sampleQuestionsCall.find((s) => s.role === "tool");
    expect(questionsOf(call?.input).length).toBe(2);
  });

  test("report the waiting question as Herdr's message starts it", () => {
    const [question] = questionsOf(
      samplePendingQuestion.find((s) => s.role === "tool")?.input,
    );
    expect(sampleWaitingQuestion.question.startsWith(question!.question)).toBe(
      true,
    );
  });
});
