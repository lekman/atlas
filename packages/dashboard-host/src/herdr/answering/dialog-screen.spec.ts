// Ported from test_herdr_ask.py (ReadDialog) and test_herdr_ask_newer.py (ReadNewerDialog). The screens
// were copied from live Claude Code 2.1, 2.1.340 and 2.1.345 terminals.
import { describe, expect, test } from "bun:test";
import { AnswerWords } from "./answer-words";
import { DialogScreen } from "./dialog-screen";
import { ReviewScreen } from "./review-screen";
import { ScreenMatch } from "./screen-match";
import * as newer from "./tests/newer-screens";
import { MULTI, REVIEW, RULE, SINGLE } from "./tests/older-screens";

describe("ReadDialog", () => {
  test("a single-select question has no tabs and its Other row last", () => {
    const d = DialogScreen.read(SINGLE);
    expect([d.kind, d.tabs, d.question, d.multi]).toEqual([
      "question",
      0,
      "Which depot opens first?",
      false,
    ]);
    expect(d.rows.map((r) => r.label)).toEqual([
      "North",
      "South",
      "East",
      "Type something.",
    ]);
    expect(d.cursor).toBe(0);
    expect(d.moveOn).toBeNull();
  });

  test("a multi-select question reads its boxes and its Submit line", () => {
    const d = DialogScreen.read(MULTI);
    expect([d.tabs, d.multi, d.cursor]).toEqual([1, true, 2]);
    expect(d.rows.map((r) => [r.label, r.checked])).toEqual([
      ["Gate 1", true],
      ["Gate 2", false],
      ["Gate 3", true],
      ["the west fence", false],
    ]);
    expect(d.moveOn).toEqual({ cursor: false, label: "Submit" });
  });

  test("a picked single-select row carries a tick", () => {
    const d = DialogScreen.read(SINGLE.replace("  2. South", "  2. South ✔"));
    expect([d.rows[1]?.label, d.rows[1]?.checked]).toEqual(["South", true]);
  });

  test("the review tab", () => {
    const d = DialogScreen.read(REVIEW);
    expect([d.kind, d.tabs]).toEqual(["review", 2]);
  });

  test("no dialog", () => {
    expect(DialogScreen.read("❯ ls\n  depot\n").kind).toBe("none");
  });

  test("a numbered description is not a row", () => {
    const d = DialogScreen.read(
      SINGLE.replace("     The north yard", "     1. Check the yard"),
    );
    expect(d.rows.map((r) => r.label)).toEqual([
      "North",
      "South",
      "East",
      "Type something.",
    ]);
    expect(AnswerWords.moves(d.cursor, 1)).toEqual(["down"]);
  });

  test("the review must match every character it shows", () => {
    const sent =
      "the west fence and the north gate, then the yard behind the depot, and last the road to the harbour";
    expect(AnswerWords.sameWords(sent, sent)).toBe(true);
    expect(AnswerWords.sameWords(sent, `${sent.slice(0, 90)}…`)).toBe(true);
    expect(
      AnswerWords.sameWords(sent, `${sent.slice(0, 85)}X${sent.slice(86)}`),
    ).toBe(false);
    expect(AnswerWords.sameWords(sent, sent.slice(0, 30))).toBe(false);
  });

  test("a cut question still matches", () => {
    expect(
      ScreenMatch.sameQuestion(
        "Which **gates** need a check?",
        "which gates need  a check?",
      ),
    ).toBe(true);
    expect(
      ScreenMatch.sameQuestion(
        "Which gates need a check before the",
        "Which gates need a check before the depot opens?",
      ),
    ).toBe(true);
    expect(
      ScreenMatch.sameQuestion(
        "Which depot opens first?",
        "Which gates need a check?",
      ),
    ).toBe(false);
  });
});

describe("ReadNewerDialog", () => {
  test("a question behind tabs", () => {
    const d = DialogScreen.read(newer.TABS);
    expect([d.kind, d.tabs, d.headers, d.multi, d.cursor]).toEqual([
      "question",
      2,
      ["Gate", "Checks"],
      false,
      0,
    ]);
    expect(d.question.startsWith("Which gate opens first? The yard")).toBe(
      true,
    );
    expect(d.question.endsWith("before the first delivery arrives.")).toBe(
      true,
    );
    expect(d.rows.map((r) => [r.label, r.description])).toEqual([
      [
        "North gate (Recommended)",
        "Faces the yard, and opens before the first delivery.",
      ],
      ["South gate", "1. Faces the road"],
      ["Type something else", ""],
    ]);
  });

  test("a multi-select question", () => {
    const d = DialogScreen.read(newer.MULTI);
    expect([d.headers, d.multi, d.cursor]).toEqual([
      ["Gate", "Checks"],
      true,
      2,
    ]);
    expect(d.rows.map((r) => r.checked)).toEqual([true, false, false]);
    expect(d.moveOn).toEqual({ cursor: false, label: "Next" });
  });

  test("one question alone has no tabs", () => {
    const d = DialogScreen.read(newer.ALONE);
    expect([d.kind, d.tabs, d.question]).toEqual([
      "question",
      0,
      "Which gate opens first?",
    ]);
    expect([d.rows[1]?.label, d.rows[1]?.checked]).toEqual([
      "South gate",
      true,
    ]);
  });

  test("the review", () => {
    const d = DialogScreen.read(newer.REVIEW);
    expect([d.kind, d.tabs]).toEqual(["review", 2]);
    expect(ReviewScreen.ask(d)).toEqual([
      "North gate",
      'Smoke, Load, "my own, long words"',
    ]);
  });

  test("words like the dialog are no dialog", () => {
    for (const screen of [
      "  Ask · Gate\n  ❯ 1. North\n",
      `${RULE}\n  Ask · Gate\n  ❯ 1. North\n`,
      "Ask  the team  first\n  1. North\n  x · Esc to cancel\n",
    ])
      expect(DialogScreen.read(screen).kind).toBe("none");
  });
});

describe("DialogScreen.column", () => {
  test("where a row's number starts, or -1 for a line that is no row", () => {
    expect(DialogScreen.column("❯ 12. North")).toBe(2);
    expect(DialogScreen.column("North")).toBe(-1);
  });
});
