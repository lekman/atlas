import { HerdrError } from "../../errors";

/** The error a call failed with, as the Python tests' assertRaises caught it. */
export class Refusal {
  /** The error the work rejected with; fails when it did not reject. */
  static async of(work: Promise<unknown>): Promise<Error> {
    try {
      await work;
    } catch (error) {
      if (error instanceof Error) return error;
      throw error;
    }
    throw new Error("the call did not fail");
  }

  /** The HerdrError the work rejected with, whose message matches `pattern` (assertRaisesRegex). */
  static async herdr(
    work: Promise<unknown>,
    pattern?: RegExp,
  ): Promise<HerdrError> {
    const error = await Refusal.of(work);
    if (!(error instanceof HerdrError)) throw error;
    if (pattern && !pattern.test(error.message))
      throw new Error(`"${error.message}" does not match ${pattern}`);
    return error;
  }
}
