// biome-ignore-all lint/complexity/useMathMinMax: baseline in architecture.json
import { HerdrError } from "../errors";
import { AnswerWords } from "./answer-words";
import type { Dialog } from "./dialog";
import { PythonLooseValues } from "./python-loose-values";
import { QuestionKeys } from "./question-keys";
import { ReviewScreen } from "./review-screen";
import { ROW } from "./types";

/**
 * The last step of a call of several questions: the Review your answers
 * screen, checked against what was answered before Submit answers is
 * pressed, so a wrong answer is never sent.
 */
export class ReviewKeys extends QuestionKeys {
  /** Checks the review lists each answer as sent, then presses Submit answers. */
  async submit(): Promise<void> {
    const dialog = await this.read();
    if (dialog.kind !== "review")
      throw new HerdrError(
        `${this.address} did not reach the review of the answers; nothing was submitted`,
      );
    const newer = dialog.headers !== null;
    const listed = newer
      ? ReviewScreen.ask(dialog)
      : ReviewScreen.answers(dialog.lines);
    if (listed.length !== this.expected.length)
      throw new HerdrError(
        `the review in ${this.address} lists ${listed.length} answers; nothing was submitted`,
      );
    for (const [i, words] of this.expected.entries()) {
      const shown = listed[i] ?? "";
      const same = newer
        ? AnswerWords.sameWords(
            AnswerWords.unquoted(words),
            AnswerWords.unquoted(shown),
          )
        : AnswerWords.sameWords(words, shown);
      if (!same)
        throw new HerdrError(
          `the review in ${this.address} does not show ${PythonLooseValues.repr(words)}; nothing was submitted`,
        );
    }
    await this.pressSubmit(dialog);
  }

  /** Presses Submit answers on the review. */
  async pressSubmit(dialog: Dialog): Promise<void> {
    const rows = dialog.lines.filter((line) => ROW.test(line));
    const cursor = rows.findIndex((line) => ROW.exec(line)?.[1]);
    const target = rows.findIndex((line) =>
      line.toLowerCase().includes("submit answers"),
    );
    if (target < 0)
      throw new HerdrError(
        `no Submit answers in the review in ${this.address}`,
      );
    await this.keys(
      ...AnswerWords.moves(cursor < 0 ? 0 : cursor, target),
      "enter",
    );
  }
}
