import { PythonText } from "../../core/python-text";
import { Dialog } from "./dialog";
import { ScreenMatch } from "./screen-match";
import {
  ASK,
  ASK_FOOTER,
  BOX,
  type DialogRow,
  HEADER,
  MOVE_ON,
  type MoveOn,
  NAME_GAP,
  NAME_TICK,
  REVIEW,
  ROW,
  RULE,
} from "./types";

/**
 * Reads the question dialog at the bottom of a terminal's screen, in both
 * layouts Claude Code draws: the older one with ☐ tabs, and the "Ask" line of
 * 2.1.340 and later (Python's `read_dialog`, `read_ask` and `read_rows`).
 */
export class DialogScreen {
  /** The dialog at the bottom of a terminal's screen, from its last tab or header line. */
  static read(screen: string): Dialog {
    const lines = PythonText.splitLines(screen);
    let start = -1;
    let ask = -1;
    lines.forEach((line, i) => {
      if (HEADER.test(line)) start = i;
      if (ASK.test(line) && i && RULE.test(lines[i - 1] ?? "")) ask = i;
    });
    if (ask > start) return DialogScreen.readAsk(lines.slice(ask));
    if (start < 0) return Dialog.none();
    const header = lines[start] ?? "";
    let end = lines.findIndex((line, i) => i > start && RULE.test(line));
    if (end < 0) end = lines.length;
    const body = lines.slice(start + 1, end);
    const tabs = PythonText.strip(header).startsWith("←")
      ? Array.from(header).filter((c) => c === "☐" || c === "☒").length
      : 0;
    const first =
      body.map((line) => PythonText.strip(line)).find((text) => text) ?? "";
    if (first === REVIEW)
      return new Dialog("review", tabs, REVIEW, [], null, body);
    const [question, rows, moveOn] = DialogScreen.readRows(body);
    const kind = rows.length ? "question" : "none";
    return new Dialog(kind, tabs, question, rows, moveOn, body);
  }

  /** The dialog as Claude Code 2.1.340 and later draw it, from its "Ask" line on. */
  static readAsk(lines: readonly string[]): Dialog {
    const end = lines.findIndex((line) => ASK_FOOTER.test(line));
    if (end < 0) return Dialog.none();
    const body = lines.slice(1, end);
    const names = PythonText.strip(lines[0] ?? "")
      .split(NAME_GAP)
      .slice(1);
    const headers =
      names.length && names[names.length - 1] === "Submit"
        ? names.slice(0, -1).map((name) => name.replace(NAME_TICK, ""))
        : [];
    const [question, rows, moveOn] = DialogScreen.readRows(body);
    const labels = rows.map((row) => row.label);
    if (headers.length && labels.length === 2) {
      if (labels[0] === "Submit answers" && labels[1] === "Cancel")
        return new Dialog(
          "review",
          headers.length,
          REVIEW,
          [],
          null,
          body,
          headers,
        );
    }
    const kind = rows.length ? "question" : "none";
    return new Dialog(
      kind,
      headers.length,
      question,
      rows,
      moveOn,
      body,
      headers,
    );
  }

  /** A dialog's question, its rows, each with the description under it, and its Next or Submit line. */
  static readRows(
    body: readonly string[],
  ): [string, DialogRow[], MoveOn | null] {
    let first = body.findIndex((line) => ROW.test(line));
    if (first < 0) first = body.length;
    const question = ScreenMatch.screenText(body.slice(0, first));
    const rows: DialogRow[] = [];
    let moveOn: MoveOn | null = null;
    const column =
      first < body.length ? DialogScreen.column(body[first] ?? "") : -1;
    for (const line of body.slice(first)) {
      const found = ROW.exec(line);
      // A description is indented under its option, so a numbered one starts right of the options' numbers.
      if (found && DialogScreen.column(line) === column) {
        rows.push(
          DialogScreen.row(found[3] ?? "", rows.length, Boolean(found[1])),
        );
        continue;
      }
      const next = MOVE_ON.exec(line);
      if (next) moveOn = { cursor: Boolean(next[1]), label: next[2] ?? "" };
      else if (rows.length && moveOn === null) {
        const last = rows[rows.length - 1] as DialogRow;
        last.description = PythonText.strip(
          `${last.description} ${PythonText.strip(line)}`,
        );
      }
    }
    return [question, rows, moveOn];
  }

  /** Where a numbered line's number starts (Python's `.start(2)`), or -1 when the line is no row. */
  static column(line: string): number {
    return ROW.exec(line)?.indices?.[2]?.[0] ?? -1;
  }

  /** One row from its label: a [ ] box or a ✔ after the label ticks it. */
  private static row(text: string, index: number, cursor: boolean): DialogRow {
    let label = text;
    const box = BOX.exec(label);
    let checked = box !== null && PythonText.strip(box[1] ?? "") !== "";
    if (box) label = box[2] ?? "";
    else if (label.endsWith(" ✔")) {
      label = PythonText.stripEnd(label.slice(0, -2));
      checked = true;
    }
    return {
      index,
      label,
      checked,
      cursor,
      box: box !== null,
      description: "",
    };
  }
}
