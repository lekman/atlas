import type { AnswerInput, DialogAnswerer } from "../types";

/** A dialog answerer that records each call, as the Python tests replaced `herdr_ask.answer`. */
export class RecordingDialogs implements DialogAnswerer {
  /** Each call's address and answers. */
  readonly given: [string, AnswerInput[]][] = [];

  constructor(private readonly fail?: Error) {}

  async answer(
    address: string,
    answers: readonly AnswerInput[],
  ): Promise<void> {
    if (this.fail) throw this.fail;
    this.given.push([address, [...answers]]);
  }
}
