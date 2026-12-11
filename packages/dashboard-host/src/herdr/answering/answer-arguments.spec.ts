import { describe, expect, test } from "bun:test";
import { AnswerArguments } from "./answer-arguments";

describe("AnswerArguments", () => {
  test("answers for each question, their picks words only and at most 50", () => {
    const picks = [...Array(60).keys()].map((n) => `P${n}`);
    const got = AnswerArguments.of(
      {
        answers: [
          { question: " Q? ", picks: [...picks, 3, " "], other: " x " },
        ],
      },
      "Q?",
    );
    expect(got[0]?.question).toBe("Q?");
    expect(got[0]?.picks.length).toBe(50);
    expect(got[0]?.other).toBe("x");
  });

  test("an answer that names no question is refused", () => {
    expect(() =>
      AnswerArguments.of({ answers: [{ picks: ["A"] }] }, "Q?"),
    ).toThrow("each answer names its question");
    expect(() => AnswerArguments.of({ answers: ["Q?"] }, "Q?")).toThrow(
      "each answer names its question",
    );
  });

  test("the older choice or text answers the waiting question", () => {
    expect(AnswerArguments.of({ choice: " Red", text: "Blue" }, "Q?")).toEqual([
      { question: "Q?", picks: [" Red"], other: "" },
    ]);
    expect(AnswerArguments.of({ answers: [], text: " Blue " }, "Q?")).toEqual([
      { question: "Q?", picks: [], other: "Blue" },
    ]);
    expect(() => AnswerArguments.of({ choice: " ", text: 3 }, "Q?")).toThrow(
      "give a choice or an answer in your own words",
    );
  });
});
