import type { AskedQuestion } from "./ask-questions";
import { AskReplies, type AskReply } from "./ask-reply";

/** One unsent answer, and the terminal whose prompt it answers. */
interface Draft {
  address: string;
  replies: AskReply[];
}

/**
 * Unsent answers, kept by prompt outside the form. A form remounts when
 * the reader switches beams on the Map, or when a permission prompt moves
 * under its tool call in the chat; it reads its draft back here, so picks
 * and words typed before are still there. Every view names a prompt the
 * same way, by its terminal's address and the prompt Herdr reports, so
 * the Terminal view, Beam and the Map share one draft. A draft is kept
 * for the questions it was made for: when they change, as when the full
 * call replaces Herdr's one question, the form starts empty for the new
 * ones. Send keeps the draft, since the answer may not go; `keep` drops
 * it once its terminal no longer waits, whichever view answered. At most
 * MOST drafts are kept; the oldest goes first.
 */
export class QuestionDrafts {
  /** The most drafts kept at once. */
  static readonly MOST = 50;
  static readonly #held = new Map<string, Draft>();

  /** The draft name for the prompt a terminal waits on, or undefined when the terminal is not known. */
  static name(
    address: string | null | undefined,
    waiting: string,
  ): string | undefined {
    return address ? `${address}\n${waiting}` : undefined;
  }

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
    return kept?.replies ?? AskReplies.empty(questions);
  }

  /** Keeps the replies typed so far for the prompt `draft` names. */
  static put(
    draft: string | undefined,
    questions: readonly AskedQuestion[],
    replies: AskReply[],
  ): void {
    if (draft === undefined) return;
    const key = QuestionDrafts.#key(draft, questions);
    const cut = draft.indexOf("\n");
    const address = cut < 0 ? draft : draft.slice(0, cut);
    QuestionDrafts.#held.delete(key);
    QuestionDrafts.#held.set(key, { address, replies });
    for (const old of QuestionDrafts.#held.keys()) {
      if (QuestionDrafts.#held.size <= QuestionDrafts.MOST) break;
      QuestionDrafts.#held.delete(old);
    }
  }

  /**
   * Drops every draft whose terminal no longer waits. `waiting` holds the
   * addresses of the terminals that still wait on a prompt, so a draft
   * stays through a failed send and goes once the prompt is answered from
   * any view, before the same question can be asked again.
   */
  static keep(waiting: Iterable<string>): void {
    const still = new Set(waiting);
    for (const [key, draft] of QuestionDrafts.#held)
      if (!still.has(draft.address)) QuestionDrafts.#held.delete(key);
  }

  static #key(draft: string, questions: readonly AskedQuestion[]): string {
    return `${draft}\n${QuestionDrafts.shape(questions)}`;
  }
}
