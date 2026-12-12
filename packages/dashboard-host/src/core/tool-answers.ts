import { PythonJson } from "./python-json";
import { PythonText } from "./python-text";
import type { Log, ToolAnswer } from "./types";

/** A tool's answer in the shapes the Python host sent. */
export class ToolAnswers {
  /** A result: as structured content, and as text (the result as JSON unless `text` is given). */
  static ok(result: unknown, text?: string): ToolAnswer {
    return {
      content: [{ type: "text", text: text ?? PythonJson.dumps(result) }],
      structuredContent: result,
      isError: false,
    };
  }

  /** A failure, in words for a person. */
  static failed(text: string): ToolAnswer {
    return { content: [{ type: "text", text }], isError: true };
  }

  /** What Python's `str(ex)` gave: an error's message, or the value as text. */
  static message(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  /**
   * Runs one tool. A result is answered with `text(result)` as its text, or
   * the result as JSON; a failure is logged as "<name> failed: <message>"
   * and answered with the first 300 characters of the message.
   */
  static async run(
    name: string,
    log: Log,
    work: () => Promise<unknown>,
    text?: (result: never) => string,
  ): Promise<ToolAnswer> {
    let result: unknown;
    try {
      result = await work();
    } catch (error) {
      const message = ToolAnswers.message(error);
      log.write(name, "failed:", message);
      return ToolAnswers.failed(PythonText.cut(message, 300));
    }
    return ToolAnswers.ok(result, text?.(result as never));
  }
}
