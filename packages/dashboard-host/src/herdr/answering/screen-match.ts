import { PythonText } from "../../core/python-text";

/** Python's `\s`: the characters `str.isspace()` calls whitespace. */
const SPACE =
  "\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
/** Bars and markers Claude Code draws in front of, or after, a line of the dialog. */
const MARKERS = "│┃║▏▎▍▌▐❯●⏺⎿";
/** Box-drawing and block characters (U+2500 to U+259F) are drawing, never words. */
const DRAWING = /[─-▟]/gu;
const QUOTES = /["'`‘’‚‛“”„‟′″«»‹›]/gu;
const DASHES = /[‐-―−]/gu;
const MARKS = /[*_~]/gu;
const SPACES = new RegExp(`[${SPACE}]+`, "gu");
const CUT = /(?:…|\.\.\.)$/u;
/** Characters, spaces left out, that a question cut on the screen must still show. */
const SHORT = 16;
/** Characters, spaces left out, of a shared start that makes two long questions the same. */
const LONG = 60;

/**
 * Matching the question on a terminal's screen to the question an answer
 * names (Python's `herdr_match`). Claude Code wraps a long question behind
 * bars, so both sides are compared without spaces, case, Markdown marks,
 * quote characters or border characters, and a long enough shared start
 * counts as the same question.
 */
export class ScreenMatch {
  /** The words of some screen lines as one line: each without the bars and markers around it, joined by single spaces. */
  static screenText(lines: readonly string[]): string {
    return lines
      .map((line) => PythonText.stripWhere(line, ScreenMatch.edge, "both"))
      .filter((word) => word !== "")
      .join(" ");
  }

  /** Whether a character is whitespace, a bar or a marker, which `screenText` takes off each line's ends. */
  static edge(one: string): boolean {
    return PythonText.isSpace(one) || MARKERS.includes(one);
  }

  /** Text as both sides can compare it: NFKC, case folded, no quotes, one kind of dash, no Markdown marks, no drawing and no spaces. */
  static squash(text: unknown): string {
    let squashed = PythonText.casefold(PythonText.of(text).normalize("NFKC"));
    squashed = squashed.replace(DRAWING, "").replace(MARKS, "");
    squashed = squashed.replace(QUOTES, "").replace(DASHES, "-");
    return squashed.replace(SPACES, "");
  }

  /** How many characters two texts share from their start. */
  static sharedStart(first: string, second: string): number {
    const one = Array.from(first);
    const two = Array.from(second);
    let count = 0;
    while (count < one.length && count < two.length) {
      if (one[count] !== two[count]) break;
      count++;
    }
    return count;
  }

  /**
   * Whether the question on the screen is the one asked. Either side may be
   * cut, so a start of the other counts when it holds at least SHORT
   * characters, and two long questions count as the same when they share
   * their first LONG characters.
   */
  static sameQuestion(screen: string, asked: string): boolean {
    const mine = ScreenMatch.squash(asked);
    const drawn = ScreenMatch.squash(screen);
    if (mine && mine === drawn) return true;
    const theirs = drawn.replace(CUT, "");
    if (!mine || !theirs) return false;
    if (mine === theirs) return true;
    const shorter = Math.min(
      PythonText.length(mine),
      PythonText.length(theirs),
    );
    if (
      shorter >= SHORT &&
      (mine.startsWith(theirs) || theirs.startsWith(mine))
    )
      return true;
    return ScreenMatch.sharedStart(mine, theirs) >= LONG;
  }
}
