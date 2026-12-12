import { PythonText } from "../core/python-text";
import { DashboardLines } from "./dashboard-lines";
import { EditError } from "./edit-error";

/** An item line, as `- [ ]` or `- [x]`. */
export const ITEM_LINE = /^\s*- \[( |x|X)\]\s+/;

/** One line inside ## Focus that dashboard_edit.py's `scan` records. */
export interface LineRecord {
  /** The line's index in the file. */
  at: number;
  kind: "band" | "day" | "client" | "item";
  band: string | null;
  /** The index of the day heading the line sits under. */
  day?: number | null;
  /** The client heading's text, as written after "#### ". */
  client?: string | null;
  ref?: string;
  done?: boolean;
}

/** dashboard_edit.py's reading of Dashboard.md: `scan`, `find` and `block_end`. */
export class DashboardScan {
  /** One record per band, day, client and item line inside ## Focus. */
  static scan(lines: readonly string[]): LineRecord[] {
    const out: LineRecord[] = [];
    let band: string | null = null;
    let day: number | null = null;
    let client: string | null = null;
    let started = false;
    let focus = false;
    for (const [at, raw] of lines.entries()) {
      const line = DashboardLines.content(raw);
      if (raw.startsWith("## ")) {
        if (focus && started) break;
        focus = PythonText.strip(raw) === "## Focus";
        continue;
      }
      if (!focus) continue;
      const callout = /^\[!note\]-\s*(Tomorrow|Future)/.exec(line);
      if (callout) {
        band = callout[1] === "Tomorrow" ? "tomorrow" : "future";
        day = null;
        client = null;
        out.push({ at, kind: "band", band });
      } else if (line.startsWith("### ")) {
        started = true;
        if (band === null) band = "today";
        if (line.toLowerCase().startsWith("### unscheduled")) band = "backlog";
        day = at;
        client = null;
        out.push({ at, kind: "day", band });
      } else if (started) {
        const heading = /^####\s+(.+?)\s*$/s.exec(line);
        if (heading) {
          client = heading[1] ?? "";
          out.push({ at, kind: "client", band, day, client });
        } else {
          const item = ITEM_LINE.exec(line);
          if (item)
            out.push({
              at,
              kind: "item",
              band,
              day,
              client,
              ref: DashboardLines.lineRef(line),
              done: item[1] !== " ",
            });
        }
      }
    }
    return out;
  }

  /** The one item with this ref; an EditError when there is none or more than one. */
  static find(records: readonly LineRecord[], ref: string): LineRecord {
    const hits = records.filter(
      (record) => record.kind === "item" && record.ref === ref,
    );
    if (hits.length === 0)
      throw new EditError(
        "that item changed or moved since the last sync; refresh and try again",
      );
    if (hits.length > 1)
      throw new EditError(
        "two identical lines match that item; edit it in Obsidian instead",
      );
    return hits[0] as LineRecord;
  }

  /** `block_end`: the index after an item and its indented continuation lines. */
  static blockEnd(lines: readonly string[], at: number): number {
    let end = at + 1;
    while (end < lines.length) {
      const line = DashboardLines.content(lines[end] ?? "");
      if (
        !(line.startsWith("  ") || line.startsWith("\t")) ||
        PythonText.strip(line) === ""
      )
        break;
      end++;
    }
    return end;
  }
}
