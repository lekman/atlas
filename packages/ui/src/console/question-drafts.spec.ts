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

  it("names a prompt by its terminal and the prompt, and nothing without a terminal", () => {
    expect(QuestionDrafts.name("server/t6", "Which depot?")).toBe(
      "server/t6\nWhich depot?",
    );
    expect(QuestionDrafts.name(undefined, "Which depot?")).toBeUndefined();
    expect(QuestionDrafts.name(null, "Which depot?")).toBeUndefined();
  });

  it("keeps a draft while its terminal waits, as after a failed send, and drops it once it no longer does", () => {
    const picked = AskReplies.pick(
      AskReplies.empty([depot]),
      [depot],
      0,
      "North",
    );
    const t6 = QuestionDrafts.name("server/t6", "Which depot?");
    const t7 = QuestionDrafts.name("server/t7", "Which depot?");
    QuestionDrafts.put(t6, [depot], picked);
    QuestionDrafts.put(t7, [depot], picked);
    QuestionDrafts.keep(["server/t6", "server/t7"], () => true);
    expect(QuestionDrafts.get(t6, [depot])).toEqual(picked);
    QuestionDrafts.keep([], () => false);
    expect(QuestionDrafts.get(t6, [depot])).toEqual(picked);
    QuestionDrafts.keep(["server/t7"], () => true);
    expect(QuestionDrafts.get(t6, [depot])).toEqual(AskReplies.empty([depot]));
    expect(QuestionDrafts.get(t7, [depot])).toEqual(picked);
  });

  it("forgets a terminal's drafts once an answer to it is confirmed sent", () => {
    const picked = AskReplies.pick(
      AskReplies.empty([depot]),
      [depot],
      0,
      "South",
    );
    const t8 = QuestionDrafts.name("server/t8", "Which depot?");
    const t9 = QuestionDrafts.name("server/t9", "Which depot?");
    QuestionDrafts.put(t8, [depot], picked);
    QuestionDrafts.put(t9, [depot], picked);
    QuestionDrafts.forget("server/t8");
    expect(QuestionDrafts.get(t8, [depot])).toEqual(AskReplies.empty([depot]));
    expect(QuestionDrafts.get(t9, [depot])).toEqual(picked);
  });

  it("keeps no draft without a name", () => {
    const picked = AskReplies.pick(
      AskReplies.empty([depot]),
      [depot],
      0,
      "North",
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
