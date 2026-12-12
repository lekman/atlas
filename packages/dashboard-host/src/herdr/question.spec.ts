import { describe, expect, test } from "bun:test";
import { ReportedQuestions } from "./question";

// Ported from test_herdr.py ParseQuestion.
describe("ParseQuestion", () => {
  test("question with options", () => {
    expect(
      ReportedQuestions.parse(
        "answer: Which colour do you prefer? (Red · Blue)",
      ),
    ).toEqual({
      question: "Which colour do you prefer?",
      options: ["Red", "Blue"],
    });
  });

  test("text after a hook error", () => {
    const message =
      "PreToolUse hook failed: bun: command not found answer: Ship it? (Yes · No · Later)";
    expect(ReportedQuestions.parse(message)).toEqual({
      question: "Ship it?",
      options: ["Yes", "No", "Later"],
    });
  });

  test("brackets without options stay in the question", () => {
    expect(
      ReportedQuestions.parse("answer: Merge the change (the second one)?"),
    ).toEqual({
      question: "Merge the change (the second one)?",
      options: [],
    });
  });

  test("a choice with brackets of its own", () => {
    expect(
      ReportedQuestions.parse(
        "answer: Which yard? (North (Recommended) · South)",
      ),
    ).toEqual({
      question: "Which yard?",
      options: ["North (Recommended)", "South"],
    });
  });

  test("no question", () => {
    expect(ReportedQuestions.parse("trust this folder")).toBeNull();
    expect(ReportedQuestions.parse("answer:   ")).toBeNull();
  });

  // Not in the Python tests: a value that is not text, and a list that does not end the text.
  test("anything but text holds no question", () => {
    expect(ReportedQuestions.parse(null)).toBeNull();
    expect(ReportedQuestions.parse(42)).toBeNull();
    expect(ReportedQuestions.optionList("(Red · Blue) later")).toBeNull();
    expect(ReportedQuestions.optionList("Red · Blue)")).toBeNull();
  });
});
