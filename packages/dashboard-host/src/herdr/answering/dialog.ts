// biome-ignore-all lint/complexity/useMathMinMax: baseline in architecture.json
import type { DialogKind, DialogRow, MoveOn } from "./types";

/** One reading of the question dialog on a terminal's screen (Python's `herdr_ask.Dialog`). */
export class Dialog {
  /**
   * @param kind "question", "review" or "none".
   * @param tabs How many question tabs; 0 when the dialog has no tab line.
   * @param question The question's words, joined from its screen lines.
   * @param rows The numbered rows, the Other row last.
   * @param moveOn The Next or Submit line, or null.
   * @param lines The dialog's lines, for the review's check.
   * @param headers Each question's short name, as 2.1.340 and later draw them, or null for the older layout.
   */
  constructor(
    readonly kind: DialogKind,
    readonly tabs: number,
    readonly question: string,
    readonly rows: DialogRow[],
    readonly moveOn: MoveOn | null,
    readonly lines: string[],
    readonly headers: string[] | null = null,
  ) {}

  /** No dialog on the screen. */
  static none(): Dialog {
    return new Dialog("none", 0, "", [], null, []);
  }

  /** Whether the question takes several answers: its rows have boxes. */
  get multi(): boolean {
    return this.rows.some((row) => row.box);
  }

  /** Where the cursor is: a row's index, the number of rows on Next or Submit, or 0 when no line shows it. */
  get cursor(): number {
    if (this.moveOn?.cursor) return this.rows.length;
    const at = this.rows.findIndex((row) => row.cursor);
    return at < 0 ? 0 : at;
  }

  /** `rows[index]` with Python's negative indices, or Python's IndexError. */
  row(index: number): DialogRow {
    const found = this.rows[index < 0 ? this.rows.length + index : index];
    if (!found) throw new RangeError("list index out of range");
    return found;
  }
}
