import { PythonText } from "../../core/python-text";
import type { Dialog } from "./dialog";
import { ROW } from "./types";

/** The answers a review tab lists, in both layouts (Python's `review_answers` and `ask_review`). */
export class ReviewScreen {
  /** Each answer the older review lists after its "→", with the lines a long one wraps onto. */
  static answers(lines: readonly string[]): string[] {
    const found: string[] = [];
    let wrapping = false;
    for (const line of lines) {
      const text = PythonText.strip(line);
      if (text.startsWith("→")) {
        found.push(PythonText.strip(text.slice(1)));
        wrapping = true;
      } else if (!text || text.startsWith("●") || ROW.test(line)) {
        wrapping = false;
      } else if (wrapping) {
        found[found.length - 1] += ` ${text}`;
      }
    }
    return found;
  }

  /**
   * Each answer the review lists on 2.1.340 and later, in the order of the
   * tabs, with the lines a long one wraps onto. A dialog of the older layout
   * has no headers, which fails as Python's `len(None)` did.
   */
  static ask(dialog: Dialog): string[] {
    const found: string[] = [];
    for (const line of dialog.lines) {
      const text = PythonText.strip(line);
      if (ROW.test(line)) break;
      if (dialog.headers === null)
        throw new TypeError("object of type 'NoneType' has no len()");
      const header = dialog.headers[found.length];
      const name = header === undefined ? null : `${header}:`;
      if (name && text.startsWith(name)) {
        found.push(PythonText.strip(text.slice(name.length)));
      } else if (found.length && text) {
        found[found.length - 1] += ` ${text}`;
      }
    }
    return found;
  }
}
