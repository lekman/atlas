import { PythonText } from "./python-text";

/** One Markdown link `[label](target)` and where it sits in the text. */
export interface MarkdownLink {
  /** Where `[` is. */
  start: number;
  /** Just after `)`. */
  end: number;
  /** The text between the brackets. */
  label: string;
  /** The text between the parentheses. */
  target: string;
}

/**
 * Markdown read in one pass, with the answers the Python host's regular
 * expressions gave. Those patterns retry from every character, so a long
 * line of `[` or of spaces took seconds; these loops take one pass.
 */
export class MarkdownScan {
  /** Python's `[\[([^\]]+)\]\(([^)]+)\)` with finditer: each link, left to right, none overlapping. */
  static links(text: string): MarkdownLink[] {
    const found: MarkdownLink[] = [];
    let from = 0;
    for (;;) {
      const start = text.indexOf("[", from);
      if (start < 0) break;
      const close = text.indexOf("]", start + 1);
      if (close < 0) break;
      // Every "[" before `close` meets the same "]", so none of them can start a link either.
      if (close === start + 1 || text.charAt(close + 1) !== "(") {
        from = Math.max(start + 1, close);
        continue;
      }
      const end = text.indexOf(")", close + 2);
      if (end < 0) break;
      if (end === close + 2) {
        from = close + 1;
        continue;
      }
      const label = text.slice(start + 1, close);
      found.push({
        start,
        end: end + 1,
        label,
        target: text.slice(close + 2, end),
      });
      from = end + 1;
    }
    return found;
  }

  /** Python's `^####\s+\**(.+?)\**\s*$` on one line: the heading's text with the stars around it, or null. */
  static heading4(line: string): string | null {
    if (!line.startsWith("####")) return null;
    const rest = line.slice(4);
    let spaces = 0;
    while (spaces < rest.length && PythonText.isSpace(rest.charAt(spaces)))
      spaces++;
    if (spaces === 0) return null;
    const after = rest.slice(spaces);
    let stars = 0;
    while (stars < after.length && after.charAt(stars) === "*") stars++;
    const body = after.slice(stars);
    if (body) return body.slice(0, Math.max(1, MarkdownScan.closing(body)));
    // With nothing after the stars, the pattern gives back its last star, or its last space, to `(.+?)`.
    if (stars > 0) return "*";
    return spaces > 1 ? rest.charAt(spaces - 1) : null;
  }

  /** Python's re.search of "```json\s*\n([\s\S]*?)\n```": the first such block's text, or null. */
  static jsonBlock(text: string): string | null {
    const opener = "```json";
    const fence = new FenceFinder(text);
    for (
      let at = text.indexOf(opener);
      at >= 0;
      at = text.indexOf(opener, at + 1)
    ) {
      let end = at + opener.length;
      let last = -1;
      let before = -1;
      for (; end < text.length && PythonText.isSpace(text.charAt(end)); end++)
        if (text.charAt(end) === "\n") [before, last] = [last, end];
      if (last < 0) continue;
      const close = fence.from(last + 1);
      if (close >= 0) return text.slice(last + 1, close);
      // The pattern backs off to the line break before, when the last one opens the closing fence.
      if (before >= 0 && last === end - 1 && text.startsWith("```", end))
        return text.slice(before + 1, last);
    }
    return null;
  }

  /** Where the stars and spaces that end a heading start: `\**\s*$`. */
  private static closing(body: string): number {
    let at = body.length;
    while (at > 0 && PythonText.isSpace(body.charAt(at - 1))) at--;
    while (at > 0 && body.charAt(at - 1) === "*") at--;
    return at;
  }
}

/** The first "\n```" at or after a place, remembered, so the blocks of one text are searched once. */
class FenceFinder {
  private searchedFrom = Number.POSITIVE_INFINITY;
  private found = -1;

  constructor(private readonly text: string) {}

  /** The first closing fence at or after `from`, or -1. */
  from(start: number): number {
    const known =
      this.searchedFrom <= start && (this.found < 0 || this.found >= start);
    if (!known) {
      this.searchedFrom = start;
      this.found = this.text.indexOf("\n```", start);
    }
    return this.found;
  }
}
