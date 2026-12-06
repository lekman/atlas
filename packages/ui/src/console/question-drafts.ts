import type { AskedQuestion } from "./ask-questions";
import { AskReplies, type AskReply } from "./ask-reply";

/**
 * Unsent answers, kept by prompt outside the form. A form remounts when
 * the reader switches beams on the Map, or when a permission prompt moves
 * under its tool call in the chat; it reads its draft back here, so picks
 * and words typed before are still there. A draft is kept for the
 * questions it was made for: when the questions change, as when the full
 * call replaces Herdr's one question, the form starts empty for the new
 * ones. Send drops the draft, so the same question asked again later
 * starts empty too. At most MOST drafts are kept; the oldest goes first.
 */
export class QuestionDrafts {
  /** The most drafts kept at once. */
  static readonly MOST = 50;
  static readonly #held = new Map<string, AskReply[]>();

  /** What the questions ask and offer, so a draft is never shown for other questions. */
  static shape(questions: readonly AskedQuestion[]): string {
    return JSON.stringify(
      questions.map((q) => [
        q.question,
        q.multiSelect,
        q.options.map((o) => o.label),
      ]),
    );
  }

  /** The unsent replies for the prompt `draft` names, or empty replies for its questions. */
  static get(
    draft: string | undefined,
    questions: readonly AskedQuestion[],
  ): AskReply[] {
    const kept =
      draft === undefined
        ? undefined
        : QuestionDrafts.#held.get(QuestionDrafts.#key(draft, questions));
    return kept ?? AskReplies.empty(questions);
  }

  /** Keeps the replies typed so far for the prompt `draft` names. */
  static put(
    draft: string | undefined,
    questions: readonly AskedQuestion[],
    replies: AskReply[],
  ): void {
    if (draft === undefined) return;
    const key = QuestionDrafts.#key(draft, questions);
    QuestionDrafts.#held.delete(key);
    QuestionDrafts.#held.set(key, replies);
    for (const old of QuestionDrafts.#held.keys()) {
      if (QuestionDrafts.#held.size <= QuestionDrafts.MOST) break;
      QuestionDrafts.#held.delete(old);
    }
  }

  /** Forgets the draft for the prompt `draft` names, once its answer is sent. */
  static drop(
    draft: string | undefined,
    questions: readonly AskedQuestion[],
  ): void {
    if (draft !== undefined)
      QuestionDrafts.#held.delete(QuestionDrafts.#key(draft, questions));
  }

  static #key(draft: string, questions: readonly AskedQuestion[]): string {
    return `${draft}\n${QuestionDrafts.shape(questions)}`;
  }
}
