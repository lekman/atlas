// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { AskedQuestion } from "./ask-questions";
import { AskReplies } from "./ask-reply";

const option = (label: string) => ({
  label,
  title: label,
  description: "",
  recommended: false,
});
const depot: AskedQuestion = {
  question: "Which depot opens first?",
  header: "Depot",
  multiSelect: false,
  options: ["North", "South", "East"].map(option),
};
const gates: AskedQuestion = {
  question: "Which gates need a check?",
  header: "Gates",
  multiSelect: true,
  options: ["Gate 1", "Gate 2", "Gate 3"].map(option),
};
const both = [depot, gates];

describe("AskReplies", () => {
  it("starts with no answer for each question, and is not ready", () => {
    const replies = AskReplies.empty(both);
    expect(replies).toEqual([
      { question: depot.question, picks: [], other: "" },
      { question: gates.question, picks: [], other: "" },
    ]);
    expect(AskReplies.ready(replies)).toBe(false);
    expect(AskReplies.ready([])).toBe(false);
  });

  it("keeps one pick in a single-select question", () => {
    let replies = AskReplies.pick(AskReplies.empty(both), both, 0, "North");
    replies = AskReplies.pick(replies, both, 0, "East");
    expect(replies[0]!.picks).toEqual(["East"]);
  });

  it("toggles picks in a multi-select question, in the options' order", () => {
    let replies = AskReplies.empty(both);
    for (const label of ["Gate 3", "Gate 1", "Gate 2", "Gate 2"])
      replies = AskReplies.pick(replies, both, 1, label);
    expect(replies[1]!.picks).toEqual(["Gate 1", "Gate 3"]);
  });

  it("lets own words replace a single-select pick, and a pick clear them", () => {
    let replies = AskReplies.pick(AskReplies.empty(both), both, 0, "North");
    replies = AskReplies.write(replies, both, 0, "West gate");
    expect(replies[0]).toEqual({
      question: depot.question,
      picks: [],
      other: "West gate",
    });
    replies = AskReplies.pick(replies, both, 0, "South");
    expect(replies[0]).toEqual({
      question: depot.question,
      picks: ["South"],
      other: "",
    });
  });

  it("keeps picks beside own words in a multi-select question", () => {
    let replies = AskReplies.pick(AskReplies.empty(both), both, 1, "Gate 2");
    replies = AskReplies.write(replies, both, 1, "the west fence");
    expect(replies[1]!.picks).toEqual(["Gate 2"]);
    expect(replies[1]!.other).toBe("the west fence");
  });

  it("is ready once every question has a pick or words, and trims the words it sends", () => {
    let replies = AskReplies.write(AskReplies.empty(both), both, 0, " West ");
    expect(AskReplies.ready(replies)).toBe(false);
    replies = AskReplies.write(replies, both, 1, "   ");
    expect(AskReplies.ready(replies)).toBe(false);
    replies = AskReplies.pick(replies, both, 1, "Gate 1");
    expect(AskReplies.ready(replies)).toBe(true);
    expect(AskReplies.sent(replies)[0]!.other).toBe("West");
  });

  it("holds no more than 2,000 characters of own words", () => {
    const replies = AskReplies.write(
      AskReplies.empty(both),
      both,
      0,
      "x".repeat(2500),
    );
    expect(replies[0]!.other).toHaveLength(2000);
  });
});
