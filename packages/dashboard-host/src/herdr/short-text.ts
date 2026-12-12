import { PythonText } from "../core/python-text";

/** The longest text a transcript step keeps, by default. */
export const TEXT_MAX = 2000;

/** Long text cut for the console, as the Python host cut it. */
export class ShortText {
  /** Text cut to `limit` characters, the last one "…"; anything that is not text is "". */
  static short(value: unknown, limit: number = TEXT_MAX): string {
    const text = typeof value === "string" ? value : "";
    return PythonText.length(text) <= limit
      ? text
      : `${PythonText.cut(text, limit - 1)}…`;
  }

  /**
   * Long text with its start and its end, since an agent's message ends
   * with what it asks of the reader (a Do list, a Decide table, a question).
   */
  static ends(value: unknown, limit: number = TEXT_MAX): string {
    const text = typeof value === "string" ? value : "";
    if (PythonText.length(text) <= limit) return text;
    const head = Math.floor(limit / 4);
    return `${PythonText.stripEnd(PythonText.cut(text, head))}\n…\n${PythonText.stripStart(PythonText.slice(text, -(limit - head - 3)))}`;
  }
}
