import { PythonText } from "../../core/python-text";
import { HerdrError } from "../errors";
import { PythonLooseValues } from "./python-loose-values";
import type { GivenAnswer } from "./types";

/** Reads the answers a `herdr_answer` call gives (Python's `herdr.answers_of`). */
export class AnswerArguments {
  /**
   * The answers, one per question of the call in its order: `answers` as
   * [{question, picks, other}], or the older single `choice` or `text` for
   * the waiting question.
   */
  static of(
    args: Readonly<Record<string, unknown>>,
    question: string,
  ): GivenAnswer[] {
    const given = args.answers;
    if (Array.isArray(given) && given.length) {
      return given.map((answer: unknown) => {
        if (
          !PythonLooseValues.isDict(answer) ||
          !PythonText.strip(PythonText.of(answer.question))
        )
          throw new HerdrError("each answer names its question");
        const picks = Array.isArray(answer.picks)
          ? (answer.picks as unknown[])
          : [];
        const other = typeof answer.other === "string" ? answer.other : "";
        return {
          question: PythonText.strip(PythonText.of(answer.question)),
          picks: picks
            .filter(
              (pick): pick is string =>
                typeof pick === "string" && PythonText.strip(pick) !== "",
            )
            .slice(0, 50),
          other: PythonText.cut(PythonText.strip(other), 2000),
        };
      });
    }
    const choice = AnswerArguments.words(args.choice);
    const text = AnswerArguments.words(args.text);
    if (!choice && !text)
      throw new HerdrError("give a choice or an answer in your own words");
    return [
      {
        question,
        picks: choice ? [choice] : [],
        other: choice ? "" : PythonText.cut(PythonText.strip(text ?? ""), 2000),
      },
    ];
  }

  /** The value when it is a string with words in it, else null. */
  private static words(value: unknown): string | null {
    return typeof value === "string" && PythonText.strip(value) ? value : null;
  }
}
