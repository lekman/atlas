// biome-ignore-all lint/suspicious/noControlCharactersInRegex: baseline in architecture.json
/**
 * Python's string rules, for code ported from the Python host. Python counts
 * and cuts text by code point and JavaScript by UTF-16 unit, so an emoji is
 * one character there and two here. These keep Python's counts.
 */

/** The characters Python's str.isspace() calls whitespace. */
const SPACE =
  "\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const SPACES = new RegExp(`[${SPACE}]+`, "g");
const ONE_SPACE = new RegExp(`^[${SPACE}]$`);
const PAIR = /[\uD800-\uDBFF][\uDC00-\uDFFF]/;
const LINE_BREAK = /\r\n|[\n\r\v\f\x1c\x1d\x1e\x85\u2028\u2029]/;

/** Text measured, cut and split as Python does it. */
export class PythonText {
  /** `len(text)`: code points, not UTF-16 units. */
  static length(text: string): number {
    if (!PAIR.test(text)) return text.length;
    let count = 0;
    for (const _ of text) count++;
    return count;
  }

  /** `text[start:end]` by code point, with Python's negative indices and clamping. */
  static slice(text: string, start = 0, end?: number): string {
    if (!PAIR.test(text)) {
      const size = text.length;
      const from = PythonText.index(start, size);
      const to = end === undefined ? size : PythonText.index(end, size);
      return to > from ? text.slice(from, to) : "";
    }
    const points = Array.from(text);
    const size = points.length;
    const from = PythonText.index(start, size);
    const to = end === undefined ? size : PythonText.index(end, size);
    return to > from ? points.slice(from, to).join("") : "";
  }

  /** `text[:count]`: the first `count` code points. */
  static cut(text: string, count: number): string {
    return PythonText.slice(text, 0, count);
  }

  /** `text.strip()`: without Python's whitespace at either end. */
  static strip(text: string): string {
    return PythonText.stripWhere(text, PythonText.isSpace, "both");
  }

  /** `text.lstrip()`. */
  static stripStart(text: string): string {
    return PythonText.stripWhere(text, PythonText.isSpace, "start");
  }

  /** `text.rstrip()`. */
  static stripEnd(text: string): string {
    return PythonText.stripWhere(text, PythonText.isSpace, "end");
  }

  /** `text.strip(chars)`, `lstrip(chars)` or `rstrip(chars)`, for characters of one UTF-16 unit. */
  static stripOf(
    text: string,
    chars: string,
    side: "both" | "start" | "end" = "both",
  ): string {
    return PythonText.stripWhere(text, (one) => chars.includes(one), side);
  }

  /**
   * Text without the characters `drop` picks at one or both ends. A loop
   * over the text, so a long run costs one pass, where an end-anchored
   * regular expression such as /x+$/ retries from every character.
   */
  static stripWhere(
    text: string,
    drop: (one: string) => boolean,
    side: "both" | "start" | "end",
  ): string {
    let start = 0;
    let end = text.length;
    if (side !== "end") while (start < end && drop(text.charAt(start))) start++;
    if (side !== "start")
      while (end > start && drop(text.charAt(end - 1))) end--;
    return text.slice(start, end);
  }

  /** `char.isspace()` for one UTF-16 unit. Every character Python calls whitespace is one unit. */
  static isSpace(one: string): boolean {
    return ONE_SPACE.test(one);
  }

  /** `text.split()`: the words between runs of whitespace. */
  static words(text: string): string[] {
    return text.split(SPACES).filter((word) => word !== "");
  }

  /** `" ".join(text.split())`: single spaces, none at either end. */
  static squash(text: string): string {
    return PythonText.words(text).join(" ");
  }

  /** `text.splitlines()`: every kind of line break Python knows, with no empty line after a last break. */
  static splitLines(text: string): string[] {
    if (text === "") return [];
    const lines = text.split(LINE_BREAK);
    if (LINE_BREAK.test(text.slice(-1)) && lines.at(-1) === "") lines.pop();
    return lines;
  }

  /** `str(value or "")`: a string as it is, anything falsy as "", anything else as JavaScript writes it. */
  static of(value: unknown): string {
    if (value === null || value === undefined || value === false) return "";
    if (value === 0 || value === "") return "";
    if (value === true) return "True";
    return typeof value === "string" ? value : String(value);
  }

  /** `text.casefold()`, as far as JavaScript's lower case and the common foldings reach. */
  static casefold(text: string): string {
    return text.toLowerCase().replace(/ß/g, "ss").replace(/ς/g, "σ");
  }

  /** A Python index into a sequence of `size`, clamped as a slice clamps it. */
  private static index(at: number, size: number): number {
    if (at < 0) return Math.max(0, size + at);
    return Math.min(at, size);
  }
}
