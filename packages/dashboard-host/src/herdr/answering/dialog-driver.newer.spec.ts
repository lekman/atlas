// Ported from test_herdr_ask_newer.py (DrivingNewer): the keys that answer the dialog as Claude Code
// 2.1.340 and later draw it, driven against NewerDialog.
import { describe, expect, test } from "bun:test";
import { DialogAnswering } from "./dialog-answering";
import type { FakeQuestion } from "./tests/fake-question";
import { FakeClock, FakeTerminals } from "./tests/fake-terminal";
import { NewerDialog } from "./tests/newer-dialog";
import { DEPOT, GATES, HARBOUR } from "./tests/older-screens";
import { Refusal } from "./tests/refusal";
import type { GivenAnswer } from "./types";
import { WaitingQuestions } from "./waiting-questions";

const given = (
  question: { question: string },
  picks: string[] = [],
  other = "",
): GivenAnswer => ({
  question: question.question,
  picks,
  other,
});

/** The dialog, with `hc` and the answering call wired to it. */
const open = (questions: FakeQuestion[], before: string[] = []) => {
  const dialog = new NewerDialog(questions);
  for (const key of before) dialog.key(key);
  const answering = new DialogAnswering(
    FakeTerminals.of((args) => dialog.hc(args)).terminals,
    new FakeClock(),
  );
  const answer = (answers: GivenAnswer[], oneByOne = false) =>
    answering.answer("t3", answers, oneByOne);
  return { dialog, answer };
};

describe("DrivingNewer", () => {
  test("one question alone", async () => {
    const { dialog, answer } = open([DEPOT]);
    await answer([given(DEPOT, ["South"])], true);
    expect(dialog.result).toEqual([["South"]]);
  });

  test("one multi-select question alone has no review", async () => {
    const { dialog, answer } = open([GATES]);
    await answer([given(GATES, ["Gate 2"], 'the "west" fence')], true);
    expect(dialog.result).toEqual([["Gate 2", 'the "west" fence']]);
  });

  test("every question of a call at once", async () => {
    const { dialog, answer } = open([DEPOT, GATES]);
    await answer([
      given(DEPOT, [], "West"),
      given(GATES, ["Gate 1", "Gate 3"], 'the "west" fence'),
    ]);
    expect(dialog.result).toEqual([
      ["West"],
      ["Gate 1", "Gate 3", 'the "west" fence'],
    ]);
  });

  test("one question at a time submits after the last", async () => {
    const { dialog, answer } = open([DEPOT, GATES]);
    await answer([given(DEPOT, ["North"])], true);
    expect(dialog.result).toBeNull();
    expect(WaitingQuestions.onScreen(dialog.screen())?.question).toBe(
      GATES.question,
    );
    await answer([given(GATES, ["Gate 2"])], true);
    expect(dialog.result).toEqual([["North"], ["Gate 2"]]);
  });

  test("the question is found on another tab", async () => {
    const { dialog, answer } = open([DEPOT, GATES], ["right", "right"]);
    await answer([given(DEPOT, ["East"])], true);
    expect([dialog.result, dialog.tab, dialog.single[0]]).toEqual([null, 1, 2]);
  });

  test("the last question first goes back to the one left out", async () => {
    const { dialog, answer } = open([DEPOT, GATES], ["right"]);
    await answer([given(GATES, ["Gate 2"])], true);
    expect([dialog.result, dialog.tab]).toEqual([null, 0]);
    await answer([given(DEPOT, ["North"])], true);
    expect(dialog.result).toEqual([["North"], ["Gate 2"]]);
  });

  test("questions that start the same are told apart", async () => {
    const start =
      "Should the nightly deployment use the production credentials when deploying to the ";
    const [east, west] = ["east region?", "west region?"].map((end) => ({
      ...DEPOT,
      question: start + end,
      options: ["Yes", "No"],
    })) as [FakeQuestion, FakeQuestion];
    const first = open([east, west]);
    await first.answer([given(west, ["Yes"])], true);
    expect([
      first.dialog.result,
      first.dialog.tab,
      first.dialog.single[1],
    ]).toEqual([null, 0, 0]);
    expect(first.dialog.answer(0).length > 0).toBe(false);
    const second = open([east, west]);
    await Refusal.herdr(
      second.answer([given({ question: start.trim() }, ["Yes"])], true),
      /more than one/,
    );
    expect(second.dialog.pressed).not.toContain("enter");
  });

  test("an answer the review shows on another row is not submitted", async () => {
    const one = DEPOT;
    const two = {
      ...DEPOT,
      question: "And the second delivery?",
      header: "Second",
    };
    const { dialog, answer } = open([one, two]);
    await answer([given(one, ["North"])], true);
    const key = dialog.key.bind(dialog);
    const slipped: string[] = [];
    dialog.key = (name: string) => {
      // The cursor moves between the read and the first enter.
      if (name === "enter" && !slipped.length) {
        slipped.push(name);
        key("down");
      }
      key(name);
    };
    await Refusal.herdr(
      answer([given(two, ["North"])], true),
      /does not show 'North'/,
    );
    expect(dialog.result).toBeNull();
  });

  test("a question on no tab picks nothing", async () => {
    const { dialog, answer } = open([DEPOT, GATES]);
    await Refusal.herdr(
      answer([given(HARBOUR, ["Leave it"])], true),
      /another question/,
    );
    expect(dialog.pressed).not.toContain("enter");
  });

  test("one answer to several questions needs the card", async () => {
    const { dialog, answer } = open([DEPOT, GATES]);
    await Refusal.herdr(answer([given(DEPOT, ["North"])]), /asks 2 questions/);
    expect(dialog.pressed).toEqual([]);
  });
});
