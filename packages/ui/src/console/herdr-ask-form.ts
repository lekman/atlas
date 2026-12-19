// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { AskAnswer } from "../sidebar/AskForm";
import { type AskedQuestion, AskQuestions } from "./ask-questions";
import type { AskReply } from "./ask-reply";
import type { HerdrBlocked } from "./herdr-terminal";

/** An answer to a Herdr ask: Beam's answer, or a question's answers from the answer form. */
export interface HerdrAnswer extends AskAnswer {
  /** Each question's picks and own words, for a question from AskUserQuestion. */
  replies?: AskReply[];
}

/** What the answer form for a blocked Herdr terminal shows, and what its answer names. */
export interface HerdrAskForm {
  /** A question from AskUserQuestion, or a permission prompt. */
  mode: "question" | "permission";
  /** The question in Herdr's words, which `herdr_answer` checks still waits. */
  waiting: string;
  /** Every question to answer: a call's questions, or the permission prompt as one question. */
  questions: AskedQuestion[];
  /** The label of the row for the person's own words, or null when the prompt has none. */
  other: string | null;
}

/** A choice from a label alone, as Herdr and the screen give them. */
const option = (label: string) => ({
  label,
  title: label,
  description: "",
  recommended: false,
});

/**
 * The answer form for what a blocked Herdr terminal waits on. A question
 * takes the call's questions the host read from the transcript; when it
 * could not, Herdr's own words and choices make one single-select
 * question. Every question takes words of the person's own, since the
 * terminal always has an Other row. A permission prompt is one question
 * whose choices are its rows, read from the screen, and it takes words
 * only when one of its rows does ("No, and tell Claude what to do
 * differently"). A prompt whose rows were not read has no form.
 */
export class HerdrAskForms {
  /** The form for a blocked terminal, or null when there is nothing it can answer. */
  static of(blocked: HerdrBlocked | null | undefined): HerdrAskForm | null {
    if (!blocked) return null;
    if (blocked.kind === "permission") {
      const rows = blocked.options ?? [];
      if (!rows.length || !blocked.message) return null;
      return {
        mode: "permission",
        waiting: blocked.message,
        questions: [
          {
            question: HerdrAskForms.prompt(blocked.message),
            header: "Permission",
            multiSelect: false,
            options: rows.map(option),
          },
        ],
        other: blocked.otherOption || null,
      };
    }
    if (!blocked.question) return null;
    const read = Array.isArray(blocked.questions)
      ? AskQuestions.read(JSON.stringify({ questions: blocked.questions }))
      : null;
    return {
      mode: "question",
      waiting: blocked.question,
      questions: read ?? [
        {
          question: blocked.question,
          header: "",
          multiSelect: false,
          options: (blocked.options ?? []).map(option),
        },
      ],
      other: "Other",
    };
  }

  /** The answer the form's replies give: a permission prompt's row or words, or every question's replies. */
  static answer(form: HerdrAskForm, replies: readonly AskReply[]): HerdrAnswer {
    if (form.mode === "question") return { replies: [...replies] };
    const reply = replies[0];
    return reply?.other
      ? { text: reply.other }
      : { choice: reply?.picks[0] ?? "" };
  }

  /**
   * A permission prompt's words without the hook errors Herdr puts before
   * them: "Approve Bash: git push". Only the parts before the first one
   * that starts with "approve" go, so a middle dot inside the command stays.
   */
  static prompt(message: string): string {
    const parts = message.split(" · ");
    const at = parts.findIndex((part) => /^approve\b/i.test(part.trim()));
    const words = (at > 0 ? parts.slice(at).join(" · ") : message).trim();
    return words ? words[0]!.toUpperCase() + words.slice(1) : message;
  }
}
