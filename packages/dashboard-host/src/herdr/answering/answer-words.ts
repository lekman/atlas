import { PythonText } from "../../core/python-text";
import { HerdrError } from "../errors";
import type { Dialog } from "./dialog";
import { PythonLooseValues } from "./python-loose-values";
import { type AnswerInput, REVIEW_PREFIX, SPACES, TEXT_MAX } from "./types";

const MARKDOWN = /[*_`]/g;
const QUOTED = /["\\]/g;
const CUT = /(?:…|\.\.\.)$/u;

/**
 * An answer's words as the dialog shows them: the row a choice names, the
 * keys from one row to another, and whether the review shows what was sent
 * (Python's `plain`, `resolve`, `moves`, `review_words`, `same_words`).
 */
export class AnswerWords {
  /** Text as both sides can compare it: no Markdown marks, single spaces, no case. */
  static plain(text: unknown): string {
    const words = PythonText.of(text)
      .replace(MARKDOWN, "")
      .replace(SPACES, " ");
    return PythonText.strip(words).toLowerCase();
  }

  /**
   * The position of the row labelled `label`: the exact label, else the one
   * row that matches after `plain`. Throws when no row, or more than one,
   * matches.
   */
  static resolve(rows: readonly { label: string }[], label: string): number {
    const exact = rows.flatMap((row, i) => (row.label === label ? [i] : []));
    const wanted = AnswerWords.plain(label);
    const loose = rows.flatMap((row, i) =>
      AnswerWords.plain(row.label) === wanted ? [i] : [],
    );
    const hits = exact.length ? exact : loose;
    if (!hits.length)
      throw new HerdrError(
        `${PythonLooseValues.repr(label)} is not one of the choices on the screen`,
      );
    if (hits.length > 1)
      throw new HerdrError(
        `${PythonLooseValues.repr(label)} matches more than one choice on the screen; nothing was pressed`,
      );
    return hits[0] as number;
  }

  /** The arrow keys from one row to another. */
  static moves(start: number, target: number): string[] {
    return target > start
      ? Array<string>(target - start).fill("down")
      : Array<string>(Math.max(0, start - target)).fill("up");
  }

  /** The choices an answer picks: its `picks` that are words. */
  static picksOf(answer: AnswerInput): string[] {
    const picks = answer.picks;
    if (!Array.isArray(picks)) return [];
    return picks.filter(
      (pick): pick is string =>
        typeof pick === "string" && PythonText.strip(pick) !== "",
    );
  }

  /** The answer's own words, trimmed and cut to what the Other row takes, or null. */
  static otherOf(answer: AnswerInput): string | null {
    const other = answer.other;
    if (typeof other !== "string" || !PythonText.strip(other)) return null;
    return PythonText.cut(PythonText.strip(other), TEXT_MAX);
  }

  /**
   * The answer as the review tab lists it: the picks in the order of the rows
   * each resolves to, then the Other words.
   */
  static reviewWords(answer: AnswerInput, dialog: Dialog): string {
    const choices = dialog.rows.slice(0, -1);
    const keyed = AnswerWords.picksOf(answer).map(
      (pick, i) => [AnswerWords.resolve(choices, pick), i, pick] as const,
    );
    keyed.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const other = AnswerWords.otherOf(answer);
    return [...keyed.map((k) => k[2]), ...(other ? [other] : [])].join(", ");
  }

  /** Text without quotes and backslashes, since the newer review draws own words as a quoted string. */
  static unquoted(text: string): string {
    return text.replace(QUOTED, "");
  }

  /**
   * Whether the review shows the answer sent, compared without spaces. A
   * long answer may be cut, so the review must show at least its first
   * REVIEW_PREFIX characters, and every character it shows must match.
   */
  static sameWords(sent: string, shown: string): boolean {
    const mine = AnswerWords.plain(sent).replace(SPACES, "");
    let theirs = AnswerWords.plain(shown).replace(SPACES, "");
    if (PythonText.length(mine) <= REVIEW_PREFIX) return mine === theirs;
    theirs = theirs.replace(CUT, "");
    return (
      PythonText.length(theirs) >= REVIEW_PREFIX && mine.startsWith(theirs)
    );
  }
}
