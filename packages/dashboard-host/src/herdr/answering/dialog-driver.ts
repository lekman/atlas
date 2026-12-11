import { PythonText } from "../../core/python-text";
import { HerdrError } from "../errors";
import { AnswerWords } from "./answer-words";
import type { Dialog } from "./dialog";
import { PythonLooseValues } from "./python-loose-values";
import { ReviewKeys } from "./review-keys";
import { ReviewScreen } from "./review-screen";
import { ScreenMatch } from "./screen-match";
import { type AnswerInput, UNANSWERED } from "./types";

/**
 * Presses the keys for one call's answers in one terminal, reading the
 * screen before each step (Python's `herdr_ask.Driver`). One driver answers
 * one call once.
 */
export class DialogDriver extends ReviewKeys {
  /** Answers the call. `oneByOne` lets one answer go to one question of several, see `oneOf`. */
  async answer(
    answers: readonly AnswerInput[],
    oneByOne = false,
  ): Promise<void> {
    let dialog = await this.read(false);
    if (dialog.kind === "none")
      throw new HerdrError(`no question on the screen of ${this.address}`);
    const first = answers[0];
    if (
      oneByOne &&
      dialog.headers?.length &&
      dialog.tabs > 1 &&
      answers.length === 1 &&
      first
    ) {
      await this.oneOf(dialog, first);
      return;
    }
    if (dialog.tabs && dialog.tabs !== answers.length)
      throw new HerdrError(
        `${this.address} asks ${dialog.tabs} questions at once; answer them all from the question card`,
      );
    if (!dialog.tabs && answers.length !== 1)
      throw new HerdrError(
        `${this.address} asks one question; the answer gave ${answers.length}`,
      );
    if (dialog.tabs) dialog = await this.firstTab(dialog, dialog.tabs);
    for (const [n, answer] of answers.entries()) {
      if (n) dialog = await this.read();
      await this.one(dialog, answer);
    }
    if (dialog.tabs) await this.submit();
  }

  /**
   * Answers one question of a call with several, on whichever tab asks it.
   * The call is submitted when no question is left; until then the next one
   * left stays on the screen for the next answer.
   */
  async oneOf(start: Dialog, answer: AnswerInput): Promise<void> {
    const tabs = start.tabs;
    const [at, found] = await this.tabOf(start, PythonText.of(answer.question));
    await this.one(found, answer);
    let dialog = await this.read();
    for (let i = 0; i < tabs; i++) {
      if (dialog.kind !== "question") break;
      dialog = await this.turn(dialog, "right");
    }
    if (dialog.kind !== "review")
      throw new HerdrError(
        `${this.address} did not reach the review of the answers; nothing was submitted`,
      );
    const listed = ReviewScreen.ask(dialog);
    if (listed.length !== tabs)
      throw new HerdrError(
        `the review in ${this.address} lists ${listed.length} answers; nothing was submitted`,
      );
    const sent = this.expected[0] ?? "";
    if (
      !AnswerWords.sameWords(
        AnswerWords.unquoted(sent),
        AnswerWords.unquoted(listed[at] ?? ""),
      )
    )
      throw new HerdrError(
        `the review in ${this.address} does not show ${PythonLooseValues.repr(sent)}; nothing was submitted`,
      );
    const left = listed.indexOf(UNANSWERED);
    if (left >= 0) {
      for (let i = 0; i < tabs - left; i++)
        dialog = await this.turn(dialog, "left");
      return;
    }
    await this.pressSubmit(dialog);
  }

  /**
   * Goes to the tab that asks `asked`, and says which it is. The same words
   * win. A question cut short counts only when one tab alone can be it.
   */
  async tabOf(start: Dialog, asked: string): Promise<[number, Dialog]> {
    const tabs = start.tabs;
    const near: number[] = [];
    let dialog = await this.firstTab(start, tabs);
    for (let at = 0; at < tabs; at++) {
      if (at) dialog = await this.turn(dialog, "right");
      if (
        dialog.kind === "question" &&
        ScreenMatch.squash(dialog.question) === ScreenMatch.squash(asked)
      )
        return [at, dialog];
      if (DialogDriver.shows(dialog, asked)) near.push(at);
    }
    const only = near[0];
    if (near.length !== 1 || only === undefined) {
      const why = near.length
        ? "could be more than one question"
        : "is another question";
      throw new HerdrError(
        `${this.address}: ${PythonLooseValues.repr(PythonText.cut(asked, 80))} ${why}; nothing was pressed`,
      );
    }
    for (let i = 0; i < tabs - 1 - only; i++)
      dialog = await this.turn(dialog, "left");
    return [only, dialog];
  }
}
