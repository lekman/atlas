// Ported from test_herdr.py: AnswerCall (herdr_answer checks the waiting question with `hc get`, then
// hands the answers to the dialog driver) and Permission (the prompt checked against Herdr's message,
// then a row pressed).
import { describe, expect, test } from "bun:test";
import { HerdrError } from "../errors";
import { HerdrAnswers } from "./herdr-answers";
import { FakeClock, FakeTerminals, type HcRunner } from "./tests/fake-terminal";
import { PERMISSION } from "./tests/herdr-screens";
import { RecordingDialogs } from "./tests/recording-dialogs";
import { Refusal } from "./tests/refusal";

const QUESTION = "Which colour do you prefer?";

/** herdr_answer over `hc get` reporting `status`, with the dialog driver recorded. */
const answerCall = () => {
  const call = {
    status: {
      state: "blocked",
      kind: "question",
      msg: `answer: ${QUESTION} (Red · Blue)`,
    } as Record<string, unknown>,
  };
  const dialogs = new RecordingDialogs();
  const runner: HcRunner = (args) =>
    args[0] === "get" ? JSON.stringify({ status: call.status }) : "";
  const answers = new HerdrAnswers(
    FakeTerminals.of(runner).terminals,
    new FakeClock(),
    dialogs,
  );
  return { call, dialogs, answers };
};

describe("AnswerCall", () => {
  test("a choice or own words answers the one question", async () => {
    const { dialogs, answers } = answerCall();
    let got = await answers.answer({
      address: "t3",
      question: QUESTION,
      choice: "Red",
    });
    expect(dialogs.given.at(-1)).toEqual([
      "t3",
      [{ question: QUESTION, picks: ["Red"], other: "" }],
    ]);
    expect(got.choice).toBe("Red");
    got = await answers.answer({
      address: "t3",
      question: QUESTION,
      text: " Green ",
    });
    expect(dialogs.given.at(-1)?.[1][0]?.other).toBe("Green");
    expect(got.text).toBe("Green");
    expect(got.at).toBe("2026-12-11T09:30:00.250000+00:00");
  });

  test("answers for every question of a call", async () => {
    const { dialogs, answers } = answerCall();
    const given = [
      { question: QUESTION, picks: ["Red"] },
      { question: "Which sizes?", picks: ["S", "M"], other: "XL" },
    ];
    const got = await answers.answer({
      address: "t3",
      question: QUESTION,
      answers: given,
    });
    expect(dialogs.given.at(-1)?.[1]).toEqual([
      { question: QUESTION, picks: ["Red"], other: "" },
      { question: "Which sizes?", picks: ["S", "M"], other: "XL" },
    ]);
    expect(got.answered).toBe(true);
    expect("choice" in got).toBe(false);
    expect(Object.keys(got)).toEqual([
      "address",
      "question",
      "answered",
      "answers",
      "at",
    ]);
  });

  test("nothing is pressed when the question changed or no answer is given", async () => {
    const { call, dialogs, answers } = answerCall();
    for (const args of [
      { question: "Which size?", choice: "Red" },
      { question: QUESTION },
      { question: QUESTION, answers: [{ picks: ["Red"] }] },
    ])
      await Refusal.herdr(answers.answer({ address: "t3", ...args }));
    call.status = { state: "working" };
    await Refusal.herdr(
      answers.answer({ address: "t3", question: QUESTION, choice: "Red" }),
      /no longer waits/,
    );
    expect(dialogs.given).toEqual([]);
  });

  test("a bad address or no question runs nothing", async () => {
    const { answers } = answerCall();
    await Refusal.herdr(
      answers.answer({ address: "t3; rm", question: QUESTION }),
      /^no terminal address$/,
    );
    await Refusal.herdr(
      answers.answer({ address: "t3", question: "  " }),
      /^say which question you answer$/,
    );
  });
});

/** answer_permission over a screen that shows PERMISSION, recording what else `hc` was asked. */
const permission = () => {
  const pressed: string[][] = [];
  const runner: HcRunner = (args) => {
    if (args[0] === "read") return PERMISSION;
    pressed.push(args.slice(2));
    return "";
  };
  const answers = new HerdrAnswers(
    FakeTerminals.of(runner).terminals,
    new FakeClock(),
    new RecordingDialogs(),
  );
  return { pressed, answers };
};
const PROMPT = "Approve Bash: git push -q";

describe("Permission", () => {
  test("Approve picks the plain Yes", async () => {
    const { pressed, answers } = permission();
    const got = await answers.answerPermission(
      "t3",
      { msg: PROMPT },
      PROMPT,
      "Approve",
    );
    expect(pressed).toEqual([["enter"]]);
    expect(got.choice).toBe("Approve");
  });

  test("a row is picked by its label", async () => {
    const { pressed, answers } = permission();
    const got = await answers.answerPermission(
      "t3",
      { msg: PROMPT },
      PROMPT,
      "Yes, and don't ask again for git push commands in /work/kestrel",
    );
    expect(pressed).toEqual([["down", "enter"]]);
    expect(String(got.choice).startsWith("Yes, and don't ask again")).toBe(
      true,
    );
  });

  test("own words go on the row that takes them", async () => {
    const { pressed, answers } = permission();
    const got = await answers.answerPermission(
      "t3",
      { msg: PROMPT },
      PROMPT,
      null,
      " Push to the fork instead ",
    );
    expect(pressed).toEqual([
      ["down", "down"],
      ["t3", "Push to the fork instead"],
    ]);
    expect(got.text).toBe("Push to the fork instead");
  });

  test("Reject presses Escape", async () => {
    const { pressed, answers } = permission();
    await answers.answerPermission("t3", { msg: PROMPT }, PROMPT, "reject");
    expect(pressed).toEqual([["esc"]]);
  });

  test("nothing is pressed when the prompt changed or the choice is not there", async () => {
    const { pressed, answers } = permission();
    const failures = [
      answers.answerPermission(
        "t3",
        { msg: "Approve Bash: rm notes.md" },
        PROMPT,
        "Approve",
      ),
      answers.answerPermission("t3", { msg: PROMPT }, PROMPT, "Maybe"),
      answers.answerPermission("t3", { msg: PROMPT }, PROMPT, null),
    ];
    for (const failure of failures)
      expect(await Refusal.of(failure)).toBeInstanceOf(HerdrError);
    expect(pressed).toEqual([]);
  });

  test("herdr_answer sends a permission prompt to its rows", async () => {
    const status = { state: "blocked", kind: "permission", msg: PROMPT };
    const pressed: string[][] = [];
    const runner: HcRunner = (args) => {
      if (args[0] === "get") return JSON.stringify({ status });
      if (args[0] === "read") return PERMISSION;
      pressed.push(args.slice(2));
      return "";
    };
    const answers = new HerdrAnswers(
      FakeTerminals.of(runner).terminals,
      new FakeClock(),
      new RecordingDialogs(),
    );
    const got = await answers.answer({
      address: "t3",
      question: PROMPT,
      choice: "Approve",
    });
    expect([got.choice, pressed]).toEqual(["Approve", [["enter"]]]);
  });
});
