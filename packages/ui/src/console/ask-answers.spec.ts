import { sampleAnsweredQuestion, sampleQuestionsCall } from "@atlas/fixtures";
import { describe, expect, it } from "bun:test";

import { AskAnswers } from "./ask-answers";
import { AskQuestions } from "./ask-questions";

const read = (
  steps: readonly { role: string; input?: string; text: string }[],
) => {
  const questions = AskQuestions.read(
    steps.find((s) => s.role === "tool")?.input,
  )!;
  const result = steps.find((s) => s.role === "result")!.text;
  return { questions, answers: AskAnswers.read(result, questions) };
};

describe("AskAnswers.read", () => {
  it("reads the answer to one question", () => {
    expect(read(sampleAnsweredQuestion).answers).toEqual([
      "depot-new (Recommended)",
    ]);
  });

  it("reads each answer of several, a choice of several among them", () => {
    expect(read(sampleQuestionsCall).answers).toEqual([
      "Add the route (Recommended)",
      "Yard crew, Night shift",
    ]);
  });

  it("reads the older words Claude Code wrote before the pairs", () => {
    const [q] = AskQuestions.read(
      JSON.stringify({ questions: [{ question: "Ship it?", options: [] }] }),
    )!;
    expect(
      AskAnswers.read(
        'User has answered your questions: "Ship it?"="Yes". You can now continue with the user\'s answers in mind.',
        [q!],
      ),
    ).toEqual(["Yes"]);
  });

  it("keeps quotes inside a question or an answer", () => {
    const questions = AskQuestions.read(
      JSON.stringify({
        questions: [
          { question: 'Rename "yard-old"?', options: [] },
          { question: "Why?", options: [] },
        ],
      }),
    )!;
    expect(
      AskAnswers.read(
        'Your questions have been answered: "Rename "yard-old"?"="Call it "yard-spare"", "Why?"="It is empty. Mostly.". You can now continue with these answers in mind.',
        questions,
      ),
    ).toEqual(['Call it "yard-spare"', "It is empty. Mostly."]);
  });

  it("answers by order when the result's question words differ from the call's", () => {
    const questions = AskQuestions.read(
      JSON.stringify({ questions: [{ question: "Go?", options: [] }] }),
    )!;
    expect(
      AskAnswers.read('The user answered: "Go now?"="Later".', questions),
    ).toEqual(["Later"]);
    expect(AskAnswers.read("Something else", questions)).toEqual([null]);
  });
});

describe("AskAnswers.unquote", () => {
  it("takes off the closing quote, and the comma before the next pair", () => {
    expect(AskAnswers.unquote('Yes", ', true)).toBe("Yes");
    expect(AskAnswers.unquote('Yes"  ', false)).toBe("Yes");
    expect(AskAnswers.unquote("Yes,", false)).toBe("Yes,");
  });

  it("reads a long run of spaces in time with its length", () => {
    const started = performance.now();
    AskAnswers.unquote(`"${" ".repeat(100000)}x`, true);
    expect(performance.now() - started).toBeLessThan(200);
  });
});

describe("AskAnswers.chose and ownWords", () => {
  const { questions } = read(sampleQuestionsCall);
  const [gate, notify] = questions;

  it("marks the option chosen, by its whole label or its title", () => {
    const [add, skip] = gate!.options;
    expect(AskAnswers.chose(add!, "Add the route (Recommended)", false)).toBe(
      true,
    );
    expect(AskAnswers.chose(add!, "Add the route", false)).toBe(true);
    expect(AskAnswers.chose(skip!, "Add the route (Recommended)", false)).toBe(
      false,
    );
    expect(AskAnswers.chose(skip!, null, false)).toBe(false);
  });

  it("marks each of several answers chosen", () => {
    const chosen = notify!.options.map((o) =>
      AskAnswers.chose(o, "Yard crew, Night shift", true),
    );
    expect(chosen).toEqual([true, false, true]);
  });

  it("tells an answer in the person's own words", () => {
    expect(AskAnswers.ownWords(gate!, "Ask the gate team first")).toBe(true);
    expect(AskAnswers.ownWords(gate!, "Skip gate 4")).toBe(false);
    expect(AskAnswers.ownWords(gate!, null)).toBe(false);
  });
});
