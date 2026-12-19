// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { AskAnswers } from "./ask-answers";
import { AskPicks } from "./ask-picks";
import { AskQuestions } from "./ask-questions";

/** A multi-select question with these option labels. */
const gates = (...labels: string[]) =>
  AskQuestions.read(
    JSON.stringify({
      questions: [
        {
          question: "Which gates?",
          multiSelect: true,
          options: labels.map((label) => ({ label })),
        },
      ],
    }),
  )![0]!;

describe("AskPicks.read", () => {
  it("takes the split that uses every part over a longer first name", () => {
    const question = gates("North", "North, East", "East, West");
    expect(AskPicks.read(question, "North, East, West")).toEqual([
      "North",
      "East, West",
    ]);
  });

  it("takes the longest name at each step when several splits use every part", () => {
    expect(
      AskPicks.read(gates("North, East", "East", "West"), "North, East, West"),
    ).toEqual(["North, East", "West"]);
    expect(
      AskPicks.read(
        gates("North", "East", "West", "North, East"),
        "North, East, West",
      ),
    ).toEqual(["North, East", "West"]);
  });

  it("reads from the left, longest first, when no split uses every part", () => {
    const question = gates("North", "North, East", "East, West");
    expect(AskPicks.read(question, "North, East, South")).toEqual([
      "North, East",
    ]);
    expect(AskPicks.read(question, "South, North, Dock 9")).toEqual(["North"]);
    expect(AskPicks.read(question, "Ask the yard first, then decide")).toEqual(
      [],
    );
  });

  it("matches an option by its title too", () => {
    expect(
      AskPicks.read(
        gates("North (Recommended)", "East, West"),
        "North, East, West",
      ),
    ).toEqual(["North (Recommended)", "East, West"]);
  });

  it("reads 700 parts that name no option in time in step with their length", () => {
    const question = gates(
      "North",
      "North, East",
      "East, West",
      "Dock 1, Dock 2, Dock 3",
      "South",
      "Yard",
      "Night shift",
      "Day shift",
    );
    const answer = Array.from({ length: 700 }, (_, i) => `x${i}`).join(", ");
    const started = performance.now();
    expect(AskAnswers.picks(question, answer)).toEqual([]);
    expect(AskAnswers.ownWords(question, answer)).toBe(true);
    expect(performance.now() - started).toBeLessThan(50);
  });

  it("stops at the budget for a label of hundreds of parts, taking no option", () => {
    const long = [...Array.from({ length: 400 }, () => "a"), "z"].join(", ");
    const question = gates(long, "North");
    const answer = Array.from({ length: 600 }, () => "a").join(", ");
    const started = performance.now();
    expect(AskPicks.read(question, answer)).toEqual([]);
    expect(AskAnswers.ownWords(question, answer)).toBe(true);
    expect(performance.now() - started).toBeLessThan(50);
  });

  it("reads the names of a label of 5,000 parts in time in step with the budget", () => {
    const long = Array.from({ length: 5000 }, (_, i) => `Dock ${i}`).join(", ");
    const question = gates(long, "North");
    const started = performance.now();
    expect(AskPicks.read(question, "North")).toEqual(["North"]);
    expect(AskPicks.read(question, long)).toEqual([]);
    expect(performance.now() - started).toBeLessThan(50);
  });

  it("shows an answer as written when the budget cut a name it may hold", () => {
    const parts = (head: string, part: string) =>
      [head, ...Array.from({ length: 199 }, () => part)].join(", ");
    const a = parts("A", "aaaa");
    const b = parts("B", "bbbb");
    const question = gates("B", "North", a, b);
    expect(AskPicks.read(question, `${b}, North`)).toEqual([]);
    expect(AskPicks.read(question, "B, North")).toEqual(["B", "North"]);
  });

  it("still reads a label of 50 parts within the budget", () => {
    const long = Array.from({ length: 50 }, (_, i) => `Dock ${i}`).join(", ");
    expect(AskPicks.read(gates(long, "North"), `${long}, North`)).toEqual([
      long,
      "North",
    ]);
  });

  it("reads 700 parts that all name options in time in step with their length", () => {
    const question = gates("North", "North, East", "East, West");
    const answer = Array.from({ length: 350 }, () => "North, East").join(", ");
    const started = performance.now();
    expect(AskPicks.read(question, answer)).toHaveLength(350);
    expect(performance.now() - started).toBeLessThan(50);
  });
});
