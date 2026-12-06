import { describe, expect, it } from "bun:test";

import type { AskedQuestion } from "./ask-questions";
import { AskReplies } from "./ask-reply";
import { QuestionDrafts } from "./question-drafts";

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
  options: ["North", "South"].map(option),
};
const gates: AskedQuestion = {
  question: "Which gates need a check?",
  header: "Gates",
  multiSelect: true,
  options: ["Gate 1", "Gate 2"].map(option),
};

describe("QuestionDrafts", () => {
  it("gives back the replies kept for the same prompt and questions", () => {
    const picked = AskReplies.pick(
      AskReplies.empty([depot]),
      [depot],
      0,
      "South",
    );
    QuestionDrafts.put("t3\nWhich depot?", [depot], picked);
    expect(QuestionDrafts.get("t3\nWhich depot?", [depot])).toEqual(picked);
    expect(QuestionDrafts.get("t4\nWhich depot?", [depot])).toEqual(
      AskReplies.empty([depot]),
    );
  });

  it("starts empty when the questions change, so a second question can take an answer", () => {
    const picked = AskReplies.pick(
      AskReplies.empty([depot]),
      [depot],
      0,
      "North",
    );
    QuestionDrafts.put("t5\nWhich depot?", [depot], picked);
    expect(QuestionDrafts.get("t5\nWhich depot?", [depot, gates])).toEqual(
      AskReplies.empty([depot, gates]),
    );
  });

  it("forgets a draft once sent, and keeps none without a name", () => {
    const picked = AskReplies.pick(
      AskReplies.empty([depot]),
      [depot],
      0,
      "North",
    );
    QuestionDrafts.put("t6\nWhich depot?", [depot], picked);
    QuestionDrafts.drop("t6\nWhich depot?", [depot]);
    expect(QuestionDrafts.get("t6\nWhich depot?", [depot])).toEqual(
      AskReplies.empty([depot]),
    );
    QuestionDrafts.put(undefined, [depot], picked);
    expect(QuestionDrafts.get(undefined, [depot])).toEqual(
      AskReplies.empty([depot]),
    );
  });

  it("keeps at most MOST drafts, dropping the oldest", () => {
    const picked = AskReplies.pick(
      AskReplies.empty([depot]),
      [depot],
      0,
      "North",
    );
    for (let i = 0; i <= QuestionDrafts.MOST; i++)
      QuestionDrafts.put(`many ${i}`, [depot], picked);
    expect(QuestionDrafts.get("many 0", [depot])).toEqual(
      AskReplies.empty([depot]),
    );
    expect(QuestionDrafts.get(`many ${QuestionDrafts.MOST}`, [depot])).toEqual(
      picked,
    );
  });
});
