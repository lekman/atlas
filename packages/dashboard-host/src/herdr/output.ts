import { PythonText } from "../core/python-text";
import { HerdrError } from "./errors";

/** What `hc` printed, read the way the Python host read it. */
export class HerdrOutput {
  /** The message from hc's JSON error ({error: {message}}), or its first line. */
  static errorText(out: string): string {
    try {
      const doc = JSON.parse(out) as unknown;
      if (doc && typeof doc === "object" && !Array.isArray(doc)) {
        const error = (doc as { error?: unknown }).error;
        if (error && typeof error === "object" && !Array.isArray(error))
          return PythonText.cut(
            PythonText.of((error as { message?: unknown }).message),
            300,
          );
      }
    } catch {
      // Not JSON: its first line says what went wrong.
    }
    const trimmed = PythonText.strip(out);
    return trimmed
      ? PythonText.cut(PythonText.splitLines(trimmed)[0] ?? "", 300)
      : "";
  }

  /** hc's JSON answer; `command` names it in the error when it printed none. */
  static json(out: string, command: string): unknown {
    try {
      return JSON.parse(out) as unknown;
    } catch (error) {
      throw new HerdrError(`hc ${command} didn't print JSON`, { cause: error });
    }
  }
}
