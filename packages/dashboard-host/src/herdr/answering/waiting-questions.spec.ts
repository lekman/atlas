// Ported from test_herdr_ask.py (WaitingQuestions) and test_herdr_ask_newer.py
// (ReadNewerDialog.test_the_question_for_the_card).
import { describe, expect, test } from "bun:test";
import { MULTI, REVIEW } from "./tests/newer-screens";
import { SINGLE } from "./tests/older-screens";
import { WaitingQuestions } from "./waiting-questions";

describe("WaitingQuestions", () => {
  test("the call without a result", () => {
    const entries = [
      {
        role: "tool",
        tool: "AskUserQuestion",
        toolUseId: "a",
        input: '{"questions": []}',
      },
      { role: "result", toolUseId: "a", text: "done" },
      {
        role: "tool",
        tool: "AskUserQuestion",
        toolUseId: "b",
        input:
          '{"questions": [{"question": "Which gates?", "header": "Gates", "multiSelect": true,' +
          ' "options": [{"label": "Gate 1", "description": "North side"}, {"label": ""}]}]}',
      },
    ];
    expect(WaitingQuestions.of(entries)).toEqual([
      {
        question: "Which gates?",
        header: "Gates",
        multiSelect: true,
        options: [{ label: "Gate 1", description: "North side" }],
      },
    ]);
  });

  test("none once answered or unreadable", () => {
    const answered = [
      {
        role: "tool",
        tool: "AskUserQuestion",
        toolUseId: "a",
        input: '{"questions": [{"question": "Go?"}]}',
      },
      { role: "result", toolUseId: "a", text: "Go" },
    ];
    expect(WaitingQuestions.of(answered)).toBeNull();
    const cut = [
      {
        role: "tool",
        tool: "AskUserQuestion",
        toolUseId: "a",
        input: '{"questions": [{"quest',
      },
    ];
    expect(WaitingQuestions.of(cut)).toBeNull();
    expect(WaitingQuestions.of([])).toBeNull();
  });

  test("questions that are no dicts or have no words are left out, and a number fails as Python's did", () => {
    const input =
      '{"questions": ["Go?", {"question": "  "}, {"question": "Ready?", "options": "ab"}]}';
    expect(
      WaitingQuestions.of([{ role: "tool", tool: "AskUserQuestion", input }]),
    ).toEqual([
      { question: "Ready?", header: "", multiSelect: false, options: [] },
    ]);
    expect(
      WaitingQuestions.of([
        {
          role: "tool",
          tool: "AskUserQuestion",
          input: '{"questions": [{"question": "Go?"}]}',
        },
      ]),
    ).toEqual([
      { question: "Go?", header: "", multiSelect: false, options: [] },
    ]);
    expect(() =>
      WaitingQuestions.of([
        { role: "tool", tool: "AskUserQuestion", input: '{"questions": 3}' },
      ]),
    ).toThrow("'int' object is not iterable");
  });
});

describe("The question for the card", () => {
  test("the screen's question in the shape of the transcript's, on the newer layout only", () => {
    const shown = WaitingQuestions.onScreen(MULTI);
    expect([shown?.question, shown?.multiSelect]).toEqual([
      "Which checks run?",
      true,
    ]);
    expect(shown?.options[0]).toEqual({
      label: "Smoke",
      description: "Quick check that the main paths work",
    });
    expect(WaitingQuestions.onScreen(REVIEW)).toBeNull();
    expect(WaitingQuestions.onScreen(SINGLE)).toBeNull();
  });
});
