import type { Clock } from "../../core/types";
import type { HerdrTerminals } from "../terminals";
import { DialogDriver } from "./dialog-driver";
import type { AnswerInput, DialogAnswerer } from "./types";

/** Answers the question dialog in a terminal with a new driver for each call (Python's `herdr_ask.answer`). */
export class DialogAnswering implements DialogAnswerer {
  /**
   * @param terminals Herdr's terminals, which hold the `hc` command.
   * @param clock The pause between a key and the next read.
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
  ) {}

  /**
   * Answers the question dialog in a terminal: each question in the call's
   * order, then the review. With `oneByOne`, one answer may go to one
   * question of a call that asks several.
   */
  async answer(
    address: string,
    answers: readonly AnswerInput[],
    oneByOne = false,
  ): Promise<void> {
    const driver = new DialogDriver(this.terminals, this.clock, address);
    await driver.answer(answers, oneByOne);
  }
}
