// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { HerdrAskForms } from "./herdr-ask-form";

const twoQuestions = [
  {
    question: "Which depot opens first?",
    header: "Depot",
    multiSelect: false,
    options: [{ label: "North", description: "The north yard" }],
  },
  {
    question: "Which gates need a check?",
    header: "Gates",
    multiSelect: true,
    options: [{ label: "Gate 1" }, { label: "Gate 2" }],
  },
];

describe("HerdrAskForms.of", () => {
  it("takes every question of the call the host read", () => {
    const form = HerdrAskForms.of({
      kind: "question",
      message: "answer: Which depot opens first? (North)",
      question: "Which depot opens first?",
      options: ["North"],
      questions: twoQuestions,
    });
    expect(form?.mode).toBe("question");
    expect(form?.waiting).toBe("Which depot opens first?");
    expect(form?.questions.map((q) => [q.question, q.multiSelect])).toEqual([
      ["Which depot opens first?", false],
      ["Which gates need a check?", true],
    ]);
    expect(form?.other).toBe("Other");
  });

  it("makes one single-select question of Herdr's words when the call was not read", () => {
    const form = HerdrAskForms.of({
      kind: "question",
      message: "answer: Ship it? (Yes · No)",
      question: "Ship it?",
      options: ["Yes", "No"],
      questions: null,
    });
    expect(form?.questions).toEqual([
      {
        question: "Ship it?",
        header: "",
        multiSelect: false,
        options: [
          { label: "Yes", title: "Yes", description: "", recommended: false },
          { label: "No", title: "No", description: "", recommended: false },
        ],
      },
    ]);
  });

  it("keeps a middle dot inside the command of a permission prompt", () => {
    expect(HerdrAskForms.prompt("approve Bash: printf 'north · south'")).toBe(
      "Approve Bash: printf 'north · south'",
    );
    expect(
      HerdrAskForms.prompt("hook failed · approve Bash: printf 'a · b'"),
    ).toBe("Approve Bash: printf 'a · b'");
  });

  it("makes a permission prompt one question of its rows, with own words only when a row takes them", () => {
    const blocked = {
      kind: "permission",
      message: "PreToolUse hook failed: bun · approve Bash: git push -q",
      options: ["Yes", "Yes, and don't ask again", "No"],
      otherOption: "No, and tell Claude what to do differently",
    };
    const form = HerdrAskForms.of(blocked);
    expect(form?.mode).toBe("permission");
    expect(form?.waiting).toBe(blocked.message);
    expect(form?.questions[0]?.question).toBe("Approve Bash: git push -q");
    expect(form?.questions[0]?.options.map((o) => o.label)).toEqual(
      blocked.options,
    );
    expect(form?.other).toBe("No, and tell Claude what to do differently");
    expect(
      HerdrAskForms.of({ ...blocked, otherOption: null })?.other,
    ).toBeNull();
  });

  it("gives a permission prompt a row or words, and a question every reply", () => {
    const permission = HerdrAskForms.of({
      kind: "permission",
      message: "approve Bash: ls",
      options: ["Yes", "No"],
      otherOption: "No, and tell Claude what to do differently",
    })!;
    const reply = (picks: string[], other = "") => ({
      question: "Approve Bash: ls",
      picks,
      other,
    });
    expect(HerdrAskForms.answer(permission, [reply(["Yes"])])).toEqual({
      choice: "Yes",
    });
    expect(HerdrAskForms.answer(permission, [reply([], "Use dir")])).toEqual({
      text: "Use dir",
    });
    const question = HerdrAskForms.of({
      kind: "question",
      message: "answer: Ship it? (Yes · No)",
      question: "Ship it?",
      options: ["Yes", "No"],
    })!;
    const replies = [{ question: "Ship it?", picks: ["Yes"], other: "" }];
    expect(HerdrAskForms.answer(question, replies)).toEqual({ replies });
  });

  it("has no form for a prompt whose rows were not read, or for nothing", () => {
    expect(
      HerdrAskForms.of({ kind: "permission", message: "approve Bash: ls" }),
    ).toBeNull();
    expect(HerdrAskForms.of({ kind: null, message: null })).toBeNull();
    expect(HerdrAskForms.of(undefined)).toBeNull();
  });
});
