// Ported from test_herdr_ask.py (Driving): the keys that answer Claude Code 2.1's dialog, driven against
// FakeDialog, which behaves as that dialog did when driven by hand.
import { describe, expect, test } from "bun:test";
import { DialogAnswering } from "./dialog-answering";
import { FakeDialog } from "./tests/fake-dialog";
import type { FakeQuestion } from "./tests/fake-question";
import { FakeClock, FakeTerminals, type HcRunner } from "./tests/fake-terminal";
import { DEPOT, GATES, HARBOUR } from "./tests/older-screens";
import { Refusal } from "./tests/refusal";
import type { AnswerInput } from "./types";

const answer = (runner: HcRunner, answers: AnswerInput[]): Promise<void> =>
  new DialogAnswering(
    FakeTerminals.of(runner).terminals,
    new FakeClock(),
  ).answer("t3", answers);

const runDialog = async (
  questions: FakeQuestion[],
  answers: AnswerInput[],
  before: string[] = [],
): Promise<FakeDialog> => {
  const dialog = new FakeDialog(questions);
  for (const key of before) dialog.key(key);
  await answer((args) => dialog.hc(args), answers);
  return dialog;
};

/** An `hc` whose first read shows a stale screen, then the dialog's own. */
const staleFirst =
  (dialog: FakeDialog, stale: string, reads: number[]): HcRunner =>
  (args) => {
    if (args[0] === "read") {
      reads.push(1);
      if (reads.length === 1) return stale;
    }
    return dialog.hc(args);
  };

describe("Driving", () => {
  test("single-select pick", async () => {
    const got = await runDialog(
      [DEPOT],
      [{ question: DEPOT.question, picks: ["East"] }],
    );
    expect(got.result).toEqual([["East"]]);
    expect(got.pressed).toEqual(["down", "down", "enter"]);
  });

  test("single-select in own words", async () => {
    const got = await runDialog(
      [DEPOT],
      [{ question: DEPOT.question, picks: [], other: "West gate" }],
    );
    expect(got.result).toEqual([["West gate"]]);
    expect(got.pressed).toEqual([
      "down",
      "down",
      "down",
      "type:West gate",
      "enter",
    ]);
  });

  test("single-select takes one answer", async () => {
    for (const given of [
      { picks: ["North", "South"] },
      { picks: ["North"], other: "West" },
    ])
      await Refusal.herdr(
        runDialog([DEPOT], [{ question: DEPOT.question, ...given }]),
        /takes one answer/,
      );
  });

  test("multi-select picks and own words then review", async () => {
    const got = await runDialog(
      [GATES],
      [
        {
          question: GATES.question,
          picks: ["Gate 1", "Gate 3"],
          other: "the west fence",
        },
      ],
    );
    expect(got.result).toEqual([["Gate 1", "Gate 3", "the west fence"]]);
  });

  test("multi-select unticks what was ticked by hand", async () => {
    const got = await runDialog(
      [GATES],
      [{ question: GATES.question, picks: ["Gate 2"] }],
      ["enter", "down", "down", "down", "enter"],
    );
    expect(got.result).toEqual([["Gate 2"]]);
  });

  test("multi-select empties words left in the Other row", async () => {
    const dialog = new FakeDialog([GATES]);
    dialog.cursor[0] = 3;
    dialog.type("old words");
    dialog.key("enter"); // ticked again
    dialog.pressed.length = 0;
    await answer(
      (args) => dialog.hc(args),
      [{ question: GATES.question, picks: ["Gate 1"] }],
    );
    expect(dialog.result).toEqual([["Gate 1"]]);
    expect(dialog.pressed).toContain("ctrl+u");
  });

  test("two questions from any tab", async () => {
    const answers = [
      { question: DEPOT.question, picks: [], other: "West gate" },
      { question: GATES.question, picks: ["Gate 2"], other: "the west fence" },
    ];
    for (const before of [
      [],
      ["down", "right"],
      ["right", "right"],
      ["right", "down", "down", "down"],
    ]) {
      const got = await runDialog([DEPOT, GATES], answers, before);
      expect(got.result).toEqual([["West gate"], ["Gate 2", "the west fence"]]);
    }
  });

  test("a retry from the review leaves the Other row on each tab", async () => {
    const dialog = new FakeDialog([GATES, DEPOT]);
    dialog.checked[0] = new Set([0]);
    dialog.cursor[1] = 3;
    dialog.other[1] = "West gate";
    dialog.single[1] = "other";
    dialog.tab = 2;
    await answer(
      (args) => dialog.hc(args),
      [
        { question: GATES.question, picks: ["Gate 1"] },
        { question: DEPOT.question, picks: [], other: "West gate" },
      ],
    );
    expect(dialog.result).toEqual([["Gate 1"], ["West gate"]]);
  });

  test("an exact label wins and two loose matches press nothing", async () => {
    const yes = {
      question: "Ship it?",
      header: "Ship",
      multiSelect: false,
      options: ["Yes", "yes", "Later"],
    };
    const got = await runDialog(
      [yes],
      [{ question: "Ship it?", picks: ["yes"] }],
    );
    expect(got.result).toEqual([["yes"]]);
    const dialog = new FakeDialog([yes]);
    await Refusal.herdr(
      answer(
        (args) => dialog.hc(args),
        [{ question: "Ship it?", picks: ["YES"] }],
      ),
      /more than one choice/,
    );
    expect(dialog.pressed).toEqual([]);
  });

  test("a review lists labels that differ only in case in their rows' order", async () => {
    const ship = {
      question: "Ship it?",
      header: "Ship",
      multiSelect: true,
      options: ["Yes", "Later", "yes"],
    };
    const got = await runDialog(
      [ship],
      [{ question: "Ship it?", picks: ["yes", "Later"] }],
    );
    expect(got.result).toEqual([["Later", "yes"]]);
  });

  test("multi-select first then single-select", async () => {
    const got = await runDialog(
      [GATES, DEPOT],
      [
        { question: GATES.question, picks: ["Gate 1"] },
        { question: DEPOT.question, picks: ["South"] },
      ],
    );
    expect(got.result).toEqual([["Gate 1"], ["South"]]);
  });

  test("an answer for each question", async () => {
    await Refusal.herdr(
      runDialog(
        [DEPOT, GATES],
        [{ question: DEPOT.question, picks: ["North"] }],
      ),
      /asks 2 questions at once/,
    );
  });

  test("another question on the screen stops before a key", async () => {
    const dialog = new FakeDialog([DEPOT]);
    await Refusal.herdr(
      answer(
        (args) => dialog.hc(args),
        [{ question: "Which gates need a check?", picks: ["North"] }],
      ),
      /another question/,
    );
    expect(dialog.pressed).toEqual([]);
  });

  test("a long question wrapped behind bars is answered", async () => {
    const asked = HARBOUR.question.replace('"alpha"', "“alpha”");
    const got = await runDialog(
      [HARBOUR],
      [{ question: asked, picks: ["Rewrite history (Recommended)"] }],
    );
    expect(got.result).toEqual([["Rewrite history (Recommended)"]]);
  });

  test("a long question on the screen is not taken for another", async () => {
    const dialog = new FakeDialog([HARBOUR]);
    const other = HARBOUR.question.replace(
      "Old harbour-map commits",
      "New ferry-route tags",
    );
    await Refusal.herdr(
      answer(
        (args) => dialog.hc(args),
        [{ question: other, picks: ["Leave it"] }],
      ),
      /another question/,
    );
    expect(dialog.pressed).toEqual([]);
  });

  test("the screen is read once more before a refusal", async () => {
    const dialog = new FakeDialog([DEPOT]);
    const stale = new FakeDialog([
      { ...DEPOT, question: "Which gates need a check?" },
    ]).screen();
    const reads: number[] = [];
    await answer(staleFirst(dialog, stale, reads), [
      { question: DEPOT.question, picks: ["South"] },
    ]);
    expect([reads.length, dialog.result]).toEqual([2, [["South"]]]);
  });

  test("a dialog with more questions on the second read presses nothing", async () => {
    const dialog = new FakeDialog([
      DEPOT,
      { ...DEPOT, question: "Which gates need a check?", header: "Gates" },
    ]);
    const stale = new FakeDialog([
      { ...DEPOT, question: "Which yard opens first?" },
    ]).screen();
    await Refusal.herdr(
      answer(staleFirst(dialog, stale, []), [
        { question: DEPOT.question, picks: ["South"] },
      ]),
    );
    expect([dialog.pressed, dialog.result]).toEqual([[], null]);
  });

  test("a choice not on the screen stops before a key", async () => {
    const dialog = new FakeDialog([DEPOT]);
    await Refusal.herdr(
      answer(
        (args) => dialog.hc(args),
        [{ question: DEPOT.question, picks: ["West"] }],
      ),
      /not one of the choices/,
    );
    expect(dialog.pressed).toEqual([]);
  });

  test("a review that differs submits nothing", async () => {
    const dialog = new FakeDialog([DEPOT, GATES]);
    const original = dialog.answer.bind(dialog);
    dialog.answer = (i) => [...original(i), ...(i === 1 ? ["extra"] : [])];
    await Refusal.herdr(
      answer(
        (args) => dialog.hc(args),
        [
          { question: DEPOT.question, picks: ["North"] },
          { question: GATES.question, picks: ["Gate 1"] },
        ],
      ),
      /does not show/,
    );
    expect(dialog.result).toBeNull();
  });
});
