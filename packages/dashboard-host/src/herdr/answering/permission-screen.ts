import { PythonText } from "../../core/python-text";
import { AnswerWords } from "./answer-words";
import {
  AMEND,
  PERMISSION_ASK,
  PERMISSION_FOOTER,
  type PermissionPrompt,
  type PermissionRow,
  ROW,
  RULE,
  TELL,
} from "./types";

/**
 * Reads a permission prompt, as Claude Code 2.1 draws it:
 *
 *     Do you want to proceed?
 *     ❯ 1. Yes
 *       2. Yes, and don't ask again for mkdir -p yard commands in
 *          /work/yard                              a long label wraps onto the next line
 *       3. No
 *     Esc to cancel · Tab to amend
 *
 * Up and Down move the cursor and Enter picks the row. Tab on a row lets it
 * carry your own words: "No" becomes "No, and tell Claude what to do
 * differently". Older versions list "No, and tell Claude what to do
 * differently (esc)" as a row of its own.
 */
export class PermissionScreen {
  /**
   * The last permission prompt on the screen, where `other` is the row that
   * takes your own words, or -1, and `amend` says Tab gives a row words.
   * Null when the screen shows no prompt.
   */
  static read(screen: string): PermissionPrompt | null {
    const lines = PythonText.splitLines(screen);
    let start = -1;
    lines.forEach((line, i) => {
      if (PERMISSION_ASK.test(line)) start = i;
    });
    if (start < 0) return null;
    const rows: PermissionRow[] = [];
    let amend = false;
    for (const line of lines.slice(start + 1)) {
      const found = ROW.exec(line);
      if (found) {
        rows.push({
          index: rows.length,
          label: found[3] ?? "",
          cursor: Boolean(found[1]),
        });
      } else if (PERMISSION_FOOTER.test(line)) {
        amend = AMEND.test(line);
        break;
      } else if (RULE.test(line)) {
        break;
      } else if (rows.length && PythonText.strip(line)) {
        const last = rows[rows.length - 1] as PermissionRow;
        last.label += ` ${PythonText.strip(line)}`;
      }
    }
    const told = rows.find((row) => TELL.test(row.label))?.index ?? -1;
    const plainNo = amend
      ? (rows.find((row) => AnswerWords.plain(row.label) === "no")?.index ?? -1)
      : -1;
    return {
      ask: PythonText.strip(lines[start] ?? ""),
      rows,
      other: told >= 0 ? told : plainNo,
      amend,
    };
  }
}
