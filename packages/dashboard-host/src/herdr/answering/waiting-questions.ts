import { PythonText } from "../../core/python-text";
import type { WaitingQuestion } from "../types";
import { DialogScreen } from "./dialog-screen";
import { PythonLooseValues } from "./python-loose-values";

/**
 * The questions a terminal waits on: from the transcript's AskUserQuestion
 * call that has no result yet, or from the dialog on its screen (Python's
 * `herdr_ask.waiting_questions` and `herdr_ask.screen_question`).
 */
export class WaitingQuestions {
  /**
   * The questions of the AskUserQuestion call that has no result yet, from
   * `herdr_thread` entries with detail, or null.
   */
  static of(
    entries: readonly Record<string, unknown>[],
  ): WaitingQuestion[] | null {
    const answered = new Set(
      entries
        .filter((entry) => entry.role === "result")
        .map((entry) => entry.toolUseId ?? null),
    );
    for (const entry of [...entries].reverse()) {
      if (entry.role !== "tool" || entry.tool !== "AskUserQuestion") continue;
      if (answered.has(entry.toolUseId ?? null)) return null;
      const data = WaitingQuestions.json(entry.input);
      if (data === undefined) return null;
      const questions = PythonLooseValues.isDict(data)
        ? (data.questions ?? null)
        : null;
      const found: WaitingQuestion[] = [];
      const listed = PythonLooseValues.truthy(questions)
        ? PythonLooseValues.iterate(questions)
        : [];
      for (const question of listed) {
        if (!PythonLooseValues.isDict(question)) continue;
        if (!PythonText.strip(PythonText.of(question.question))) continue;
        found.push(WaitingQuestions.question(question));
      }
      return found.length ? found : null;
    }
    return null;
  }

  /** The question a terminal's screen shows now, for the newer layout only, or null when it shows none. */
  static onScreen(screen: string): WaitingQuestion | null {
    const dialog = DialogScreen.read(screen);
    if (
      dialog.kind !== "question" ||
      dialog.headers === null ||
      !dialog.question
    )
      return null;
    return {
      question: dialog.question,
      header: "",
      multiSelect: dialog.multi,
      options: dialog.rows
        .slice(0, -1)
        .map((row) => ({ label: row.label, description: row.description })),
    };
  }

  /** One question of the call, with its options that have a label. */
  private static question(question: Record<string, unknown>): WaitingQuestion {
    const options = PythonLooseValues.truthy(question.options)
      ? PythonLooseValues.iterate(question.options)
      : [];
    return {
      question: PythonText.of(question.question),
      header: PythonText.of(question.header),
      multiSelect: question.multiSelect === true,
      options: options
        .filter(
          (option) =>
            PythonLooseValues.isDict(option) &&
            PythonLooseValues.truthy(option.label),
        )
        .map((option) => {
          const fields = option as Record<string, unknown>;
          return {
            label: PythonText.of(fields.label),
            description: PythonText.of(fields.description),
          };
        }),
    };
  }

  /** `json.loads(input or "")`: the parsed input, or undefined where Python raised ValueError. */
  private static json(input: unknown): unknown {
    if (PythonLooseValues.truthy(input) && typeof input !== "string")
      throw new TypeError(
        `the JSON object must be str, bytes or bytearray, not ${PythonLooseValues.typeName(input)}`,
      );
    const text = typeof input === "string" ? input : "";
    let data: unknown;
    try {
      data = JSON.parse(text) as unknown;
    } catch (error) {
      // Python's ValueError: the input is no JSON, so no question can be read from it.
      if (!(error instanceof SyntaxError)) throw error;
    }
    return data;
  }
}
