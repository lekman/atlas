import { MarkdownScan } from "../core/markdown-scan";
import { PythonText } from "../core/python-text";
import { CalendarDate } from "./calendar-date";
import { Sha1 } from "./sha1";

/** Callout prefixes ("> ", ">>") at the start of a line. */
const PREFIX = /^(?:>\s?)+/;
/** A day heading's start: "Friday 11 December". Python's \w takes any letter or digit. */
const DAY = /^(?:[\p{L}\p{N}_]+day)\s+(\d{1,2})\s+([\p{L}\p{N}_]+)/iu;

/** One Dashboard.md line read as sync_tasks.py and dashboard_edit.py read it. */
export class DashboardLines {
  /** `content(raw)`: the line without callout prefixes or trailing whitespace. */
  static content(raw: string): string {
    return PythonText.stripEnd(raw.replace(PREFIX, ""));
  }

  /** `strip_md`: links as their text, no `*`, `_` or backtick, single spaces. */
  static stripMarkdown(text: string): string {
    let linked = "";
    let from = 0;
    for (const link of MarkdownScan.links(text)) {
      linked += text.slice(from, link.start) + link.label;
      from = link.end;
    }
    linked += text.slice(from);
    return PythonText.squash(linked.replace(/[*_`]/g, ""));
  }

  /** `line_ref`: the first 12 hex digits of the SHA-1 of the stripped line. */
  static lineRef(line: string): string {
    return Sha1.hex(PythonText.strip(line)).slice(0, 12);
  }

  /**
   * `day_of`: the date a heading such as "Friday 11 December" names, or
   * null. The year is today's, one more for a month over six months behind,
   * one less for a month over six months ahead.
   */
  static dayOf(text: string, today: string): string | null {
    const found = DAY.exec(PythonText.strip(text));
    const month = found
      ? CalendarDate.months.findIndex(
          (name) => name.toLowerCase() === found[2]?.toLowerCase(),
        ) + 1
      : 0;
    if (!found || month === 0) return null;
    const [year, current] = today.split("-").map(Number) as [number, number];
    const guess =
      year + (month < current - 6 ? 1 : 0) - (month > current + 6 ? 1 : 0);
    return CalendarDate.of(guess, month, Number(found[1]));
  }

  /** Every Markdown link in the text, in order: [text, target]. */
  static links(text: string): [string, string][] {
    return MarkdownScan.links(text).map((link) => [link.label, link.target]);
  }
}
