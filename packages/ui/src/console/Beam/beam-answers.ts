import type { AskAnswer } from "../../sidebar/AskForm";
import type {
  AskOption,
  AskPart,
  WaitingItem,
} from "../../sidebar/waiting/model";
import type { BeamDraft } from "./types";

/** How the Beam answer form reads its state, and the answer it sends. */
export class BeamAnswers {
  /** The choice that stands for Other: an answer in the reader's own words. */
  static readonly OTHER = "\u0000other";

  /** The ask's parts, when it asks more than one thing; else null. */
  static parts(item: WaitingItem): AskPart[] | null {
    return item.parts && item.parts.length > 1 ? item.parts : null;
  }

  /**
   * One part's answer: its chosen option, or its own words when Other is
   * chosen. Only the draft's own keys count, so a question such as
   * "constructor" is not read as answered.
   */
  static partAnswer(draft: BeamDraft, question: string): string {
    const choice = BeamAnswers.own(draft.partChoice, question) ?? "";
    return choice === BeamAnswers.OTHER
      ? (BeamAnswers.own(draft.partWords, question) ?? "").trim()
      : choice;
  }

  /** A part's value in the draft, read only from the draft's own keys. */
  static own(
    values: Readonly<Record<string, string>>,
    question: string,
  ): string | undefined {
    return Object.hasOwn(values, question) ? values[question] : undefined;
  }

  /** Whether the answer can be sent: every part answered, own words written, or an option chosen. */
  static ready(parts: readonly AskPart[] | null, draft: BeamDraft): boolean {
    if (parts)
      return parts.every((p) =>
        Boolean(BeamAnswers.partAnswer(draft, p.question)),
      );
    if (draft.choice === BeamAnswers.OTHER) return Boolean(draft.text.trim());
    return draft.choice !== null;
  }

  /**
   * The answer to send: each part's answer for a question of several parts,
   * else the choice (and whether it stands for all future asks). The note
   * goes with either. A part's answer is cut at 1000 characters and the
   * note at 2000.
   */
  static answer(
    parts: readonly AskPart[] | null,
    options: readonly AskOption[],
    draft: BeamDraft,
  ): AskAnswer {
    const text = draft.text.trim();
    const note = text ? { text: text.slice(0, 2000) } : {};
    if (parts)
      return {
        answers: Object.fromEntries(
          parts.map((p) => [
            p.question,
            BeamAnswers.partAnswer(draft, p.question).slice(0, 1000),
          ]),
        ),
        ...note,
      };
    const other = draft.choice === BeamAnswers.OTHER;
    const picked = options.find((o) => o.label === draft.choice);
    return {
      ...(other || draft.choice === null ? {} : { choice: draft.choice }),
      ...(picked?.always ? { always: true } : {}),
      ...note,
    };
  }
}
