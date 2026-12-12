/** A failure to read or act on Herdr, in words the console can show as they are. */
export class HerdrError extends Error {
  /** The error's kind, for logs. */
  override readonly name: string = "HerdrError";
}

/**
 * `hc` ran past its time limit and was stopped, so what it was doing may or
 * may not have happened.
 */
export class HerdrTimeout extends HerdrError {
  /** The error's kind, for logs. */
  override readonly name: string = "HerdrTimeout";
}
