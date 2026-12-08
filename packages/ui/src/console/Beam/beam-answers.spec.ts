import { describe, expect, it } from "bun:test";

import type { AskPart } from "../../sidebar/waiting/model";
import { BeamAnswers } from "./beam-answers";
import type { BeamDraft } from "./types";

const OTHER = BeamAnswers.OTHER;
const draft = (more: Partial<BeamDraft> = {}): BeamDraft => ({
  choice: null,
  text: "",
  partChoice: {},
  partWords: {},
  ...more,
});
const parts: AskPart[] = [
  {
    question: "Which day?",
    options: [{ label: "Monday" }, { label: "Friday" }],
  },
  { question: "Which depot?", options: [{ label: "North" }] },
];
const options = [
  { label: "Yes, and for all future requests", always: true },
  { label: "Yes, once" },
];

describe("BeamAnswers.parts", () => {
  it("is the parts only when there are two or more", () => {
    expect(BeamAnswers.parts({ kind: "atlas", parts })).toBe(parts);
    expect(
      BeamAnswers.parts({ kind: "atlas", parts: parts.slice(0, 1) }),
    ).toBeNull();
    expect(BeamAnswers.parts({ kind: "atlas" })).toBeNull();
  });
});

describe("BeamAnswers.partAnswer", () => {
  it("is the chosen option, or the trimmed own words for Other", () => {
    const d = draft({
      partChoice: { "Which day?": "Monday", "Which depot?": OTHER },
      partWords: { "Which depot?": "  South  " },
    });
    expect(BeamAnswers.partAnswer(d, "Which day?")).toBe("Monday");
    expect(BeamAnswers.partAnswer(d, "Which depot?")).toBe("South");
    expect(BeamAnswers.partAnswer(d, "Unknown")).toBe("");
  });

  it("reads a question named like an object's own property as unanswered", () => {
    expect(BeamAnswers.partAnswer(draft(), "constructor")).toBe("");
    expect(BeamAnswers.own({}, "toString")).toBeUndefined();
    const named: AskPart[] = [
      { question: "constructor", options: [] },
      { question: "toString", options: [] },
    ];
    expect(BeamAnswers.ready(named, draft())).toBe(false);
    expect(() => BeamAnswers.answer(named, [], draft())).not.toThrow();
  });
});

describe("BeamAnswers.ready", () => {
  it("needs every part answered", () => {
    expect(
      BeamAnswers.ready(
        parts,
        draft({ partChoice: { "Which day?": "Monday" } }),
      ),
    ).toBe(false);
    expect(
      BeamAnswers.ready(
        parts,
        draft({
          partChoice: { "Which day?": "Monday", "Which depot?": OTHER },
          partWords: { "Which depot?": " " },
        }),
      ),
    ).toBe(false);
    expect(
      BeamAnswers.ready(
        parts,
        draft({
          partChoice: { "Which day?": "Monday", "Which depot?": "North" },
        }),
      ),
    ).toBe(true);
  });

  it("needs own words for Other, else a choice", () => {
    expect(BeamAnswers.ready(null, draft({ choice: OTHER, text: "  " }))).toBe(
      false,
    );
    expect(
      BeamAnswers.ready(null, draft({ choice: OTHER, text: "Later" })),
    ).toBe(true);
    expect(BeamAnswers.ready(null, draft())).toBe(false);
    expect(BeamAnswers.ready(null, draft({ choice: "Yes, once" }))).toBe(true);
  });
});

describe("BeamAnswers.answer", () => {
  it("sends each part's answer by its question, cut at 1000 characters, with the note", () => {
    const long = "x".repeat(1200);
    expect(
      BeamAnswers.answer(
        parts,
        [],
        draft({
          text: " See the plan ",
          partChoice: { "Which day?": "Monday", "Which depot?": OTHER },
          partWords: { "Which depot?": long },
        }),
      ),
    ).toEqual({
      answers: { "Which day?": "Monday", "Which depot?": "x".repeat(1000) },
      text: "See the plan",
    });
  });

  it("sends the choice, and always when the option stands for future asks", () => {
    expect(
      BeamAnswers.answer(null, options, draft({ choice: "Yes, once" })),
    ).toEqual({
      choice: "Yes, once",
    });
    expect(
      BeamAnswers.answer(
        null,
        options,
        draft({ choice: "Yes, and for all future requests" }),
      ),
    ).toEqual({ choice: "Yes, and for all future requests", always: true });
  });

  it("sends only the own words, cut at 2000 characters, for Other", () => {
    expect(
      BeamAnswers.answer(
        null,
        options,
        draft({ choice: OTHER, text: "y".repeat(2100) }),
      ),
    ).toEqual({ text: "y".repeat(2000) });
  });
});
