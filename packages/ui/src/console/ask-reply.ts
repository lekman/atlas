// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { AskedQuestion } from "./ask-questions";

/** One question's answer, as the answer form holds it and `herdr_answer` takes it. */
export interface AskReply {
  /** The question, as the call asks it. */
  question: string;
  /** The choices picked, by label: one at most for a single-select question. */
  picks: string[];
  /** An answer in the person's own words, for the Other row; empty when none. */
  other: string;
}

/** The most characters an answer in your own words holds, as the terminal's Other row takes it. */
export const OTHER_MOST = 2000;

/**
 * The rules of the answer form, with no state of their own. A
 * single-select question takes one answer: a pick, or words of the
 * person's own, so choosing one clears the other. A multi-select question
 * takes any picks and words beside them. Every question of a call needs
 * an answer before Send sends them all in one go.
 */
export class AskReplies {
  /** No answers yet, one for each question. */
  static empty(questions: readonly AskedQuestion[]): AskReply[] {
    return questions.map((q) => ({
      question: q.question,
      picks: [],
      other: "",
    }));
  }

  /** The answers after a row is clicked: picked alone in a single-select question, toggled in a multi-select one. */
  static pick(
    replies: readonly AskReply[],
    questions: readonly AskedQuestion[],
    index: number,
    label: string,
  ): AskReply[] {
    const multi = questions[index]?.multiSelect === true;
    return replies.map((r, i) => {
      if (i !== index) return r;
      if (!multi) return { ...r, picks: [label], other: "" };
      const picks = r.picks.includes(label)
        ? r.picks.filter((p) => p !== label)
        : [...r.picks, label];
      // Kept in the order of the options, as the terminal lists them.
      const order = questions[index]!.options.map((o) => o.label);
      picks.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      return { ...r, picks };
    });
  }

  /** The answers after the Other box changes. Words in a single-select question replace its pick. */
  static write(
    replies: readonly AskReply[],
    questions: readonly AskedQuestion[],
    index: number,
    text: string,
  ): AskReply[] {
    const multi = questions[index]?.multiSelect === true;
    const other = text.slice(0, OTHER_MOST);
    return replies.map((r, i) =>
      i !== index
        ? r
        : { ...r, other, picks: multi || !other.trim() ? r.picks : [] },
    );
  }

  /** Whether every question has an answer, so Send can send. */
  static ready(replies: readonly AskReply[]): boolean {
    return (
      replies.length > 0 &&
      replies.every((r) => r.picks.length > 0 || r.other.trim() !== "")
    );
  }

  /** The answers as they are sent: own words trimmed. */
  static sent(replies: readonly AskReply[]): AskReply[] {
    return replies.map((r) => ({ ...r, other: r.other.trim() }));
  }
}
