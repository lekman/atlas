import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import { CalendarDate } from "./calendar-date";
import { DashboardLines } from "./dashboard-lines";
import { DashboardScan, ITEM_LINE, type LineRecord } from "./dashboard-scan";
import { EditError } from "./edit-error";

/** The heading a backlog gets when the Future callout has none. */
export const UNSCHEDULED = "### Unscheduled — no day assigned";

/** dashboard_edit.py's `target_day` and `insert_item`: where a moved item lands. */
export class DashboardInsert {
  /** The target day heading's index and the lines, with Tomorrow's day or the Unscheduled section made when missing. */
  static targetDay(
    lines: string[],
    records: readonly LineRecord[],
    to: string,
    today: string,
  ): [number, string[]] {
    const days = records.filter(
      (record) => record.kind === "day" && record.band === to,
    );
    if (days[0]) return [days[0].at, lines];
    const bands = new Map<string | null, number>();
    for (const record of records)
      if (record.kind === "band") bands.set(record.band, record.at);
    if (to === "today")
      throw new EditError("there is no today section in Dashboard.md");
    let at: number;
    let added: string[];
    if (to === "tomorrow") {
      const callout = bands.get("tomorrow");
      if (callout === undefined)
        throw new EditError(
          "there is no Tomorrow callout; let /planner create it first",
        );
      at = callout + 1;
      added = [
        ">",
        `> ### ${CalendarDate.spoken(Times.nextWorkingDay(today))}`,
      ];
    } else {
      const callout = bands.get("future");
      if (callout === undefined)
        throw new EditError("there is no Future callout to hold the backlog");
      at = callout + 1;
      while (at < lines.length && (lines[at] ?? "").startsWith(">")) at++;
      added = [">", `> ${UNSCHEDULED}`];
    }
    return [
      at + added.length - 1,
      [...lines.slice(0, at), ...added, ...lines.slice(at)],
    ];
  }

  /** The item put at the end of the client's open items in that day, with the client's group made when missing. */
  static insertItem(
    lines: string[],
    dayAt: number,
    client: string,
    item: string[],
    prefix: string,
  ): string[] {
    const blank = prefix ? PythonText.stripEnd(prefix) : "";
    const end = DashboardInsert.dayEnd(lines, dayAt, prefix);
    let group: number | null = null;
    for (let at = dayAt + 1; at < end; at++)
      if (DashboardLines.content(lines[at] ?? "") === `#### ${client}`) {
        group = at;
        break;
      }
    if (group === null) {
      const at = DashboardInsert.backOverBlanks(lines, end, dayAt);
      return [
        ...lines.slice(0, at),
        blank,
        `${prefix}#### ${client}`,
        blank,
        ...item,
        ...lines.slice(at),
      ];
    }
    let groupEnd = group + 1;
    while (
      groupEnd < end &&
      !/^#{3,4} /.test(DashboardLines.content(lines[groupEnd] ?? ""))
    )
      groupEnd++;
    let lastOpen: number | null = null;
    let firstDone: number | null = null;
    for (let at = group + 1; at < groupEnd; at++) {
      const found = ITEM_LINE.exec(DashboardLines.content(lines[at] ?? ""));
      if (found && found[1] === " ")
        lastOpen = DashboardScan.blockEnd(lines, at);
      else if (found && firstDone === null) firstDone = at;
    }
    let at = lastOpen ?? firstDone;
    let added = item;
    if (at === null) {
      at = DashboardInsert.backOverBlanks(lines, groupEnd, group);
      if (at === group + 1) added = [blank, ...item];
    }
    return [...lines.slice(0, at), ...added, ...lines.slice(at)];
  }

  /** The end of a day: the next day or band heading, or the end of the callout or section. */
  private static dayEnd(
    lines: readonly string[],
    dayAt: number,
    prefix: string,
  ): number {
    let end = dayAt + 1;
    while (end < lines.length) {
      const raw = lines[end] ?? "";
      const line = DashboardLines.content(raw);
      if (
        line.startsWith("### ") ||
        line.startsWith("## ") ||
        raw.startsWith("## ") ||
        /^\[!note\]-/.test(line) ||
        (prefix && !raw.startsWith(">")) ||
        (!prefix && raw.startsWith("> [!note]-"))
      )
        break;
      end++;
    }
    return end;
  }

  /** Steps back from `at` over blank lines, never onto `floor`. */
  private static backOverBlanks(
    lines: readonly string[],
    at: number,
    floor: number,
  ): number {
    let back = at;
    while (
      back - 1 > floor &&
      PythonText.strip(DashboardLines.content(lines[back - 1] ?? "")) === ""
    )
      back--;
    return back;
  }
}
