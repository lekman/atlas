import { PythonText } from "../../core/python-text";
import { HerdrError } from "../errors";
import { AnswerWords } from "./answer-words";
import type { Dialog } from "./dialog";
import { DialogKeys } from "./dialog-keys";
import { PythonLooseValues } from "./python-loose-values";
import { ScreenMatch } from "./screen-match";
import { type AnswerInput, OTHER_EMPTY } from "./types";

/** The keys that answer the one question on the screen: its rows picked or ticked, or its Other row typed into. */
export class QuestionKeys extends DialogKeys {
  /**
   * Answers the question on the screen, which must be `answer`'s. When it
   * does not look the same, the screen is read once more, since the terminal
   * may still have been drawing it.
   */
  async one(dialog: Dialog, answer: AnswerInput): Promise<void> {
    const asked = PythonText.of(answer.question);
    let shown = dialog;
    if (!QuestionKeys.shows(shown, asked)) {
      const tabs = shown.tabs;
      shown = await this.read();
      // Whether to submit a review was decided from the first read, so a dialog that now has another
      // number of questions would be answered and never submitted.
      if (shown.tabs !== tabs)
        throw new HerdrError(
          `${this.address} showed another dialog when read again; nothing more was pressed`,
        );
    }
    if (!QuestionKeys.shows(shown, asked))
      throw new HerdrError(
        `${this.address} shows another question than ${PythonLooseValues.repr(PythonText.cut(asked, 80))}; nothing more was pressed`,
      );
    const picks = AnswerWords.picksOf(answer);
    const other = AnswerWords.otherOf(answer);
    for (const pick of picks)
      AnswerWords.resolve(shown.rows.slice(0, -1), pick);
    if (!picks.length && !other)
      throw new HerdrError("give a choice or an answer in your own words");
    this.expected.push(AnswerWords.reviewWords(answer, shown));
    if (shown.multi) await this.multi(shown, picks, other);
    else await this.single(shown, picks, other);
  }

  /** Whether the dialog read is a question, and the one asked. */
  static shows(dialog: Dialog, asked: string): boolean {
    return (
      dialog.kind === "question" &&
      ScreenMatch.sameQuestion(dialog.question, asked)
    );
  }

  /** A single-select question: one row picked with Enter, or own words typed into the Other row. */
  async single(
    dialog: Dialog,
    picks: string[],
    other: string | null,
  ): Promise<void> {
    if (picks.length + (other ? 1 : 0) !== 1)
      throw new HerdrError(
        "the question takes one answer: a choice or your own words",
      );
    if (other) {
      await this.toOther(dialog);
      await this.typeOther(other);
      return;
    }
    const target = AnswerWords.resolve(
      dialog.rows.slice(0, -1),
      picks[0] ?? "",
    );
    await this.keys(...AnswerWords.moves(dialog.cursor, target), "enter");
  }

  /** A multi-select question: each row ticked or unticked to match, the Other row typed or emptied, then Next or Submit. */
  async multi(
    dialog: Dialog,
    picks: string[],
    other: string | null,
  ): Promise<void> {
    const choices = dialog.rows.slice(0, -1);
    const wanted = new Set(
      picks.map((pick) => AnswerWords.resolve(choices, pick)),
    );
    let at = dialog.cursor;
    const keys: string[] = [];
    for (const row of choices) {
      if (row.checked !== wanted.has(row.index)) {
        keys.push(...AnswerWords.moves(at, row.index), "enter");
        at = row.index;
      }
    }
    await this.keys(...keys);
    const last = dialog.rows.length - 1;
    let shown = keys.length ? await this.read() : dialog;
    const otherRow = shown.row(last);
    if (other) {
      await this.toOther(shown);
      await this.typeOther(other);
      shown = await this.read();
      if (!shown.row(last).checked) {
        await this.keys("enter");
        shown = await this.read();
      }
      if (!shown.row(last).checked)
        throw new HerdrError(
          `the answer in your own words did not stay ticked in ${this.address}`,
        );
    } else if (otherRow.checked || !OTHER_EMPTY.test(otherRow.label)) {
      // Words left in the Other row from before: emptied, and unticked if they stay ticked.
      await this.toOther(shown);
      shown = await this.read();
      if (shown.row(last).checked) {
        await this.keys("enter");
        shown = await this.read();
      }
    }
    if (shown.moveOn === null)
      throw new HerdrError(
        `no Next or Submit under the question in ${this.address}`,
      );
    await this.keys(
      ...AnswerWords.moves(shown.cursor, shown.rows.length),
      "enter",
    );
  }

  /** The cursor on the Other row, emptied of words typed before. */
  async toOther(dialog: Dialog): Promise<void> {
    const last = dialog.rows.length - 1;
    const row = dialog.row(last);
    const empty = OTHER_EMPTY.test(row.label) ? [] : ["ctrl+u"];
    await this.keys(...AnswerWords.moves(dialog.cursor, last), ...empty);
  }
}
