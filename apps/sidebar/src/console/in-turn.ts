/**
 * Calls that wait their turn: each starts only once every call started
 * before it has settled. The Terminal view reads a terminal through one
 * of these, so a poller started again (the page shown again, Plan and
 * back, another agent) never has two host reads out at once.
 */
export class InTurn {
  #last: Promise<unknown> = Promise.resolve();

  /**
   * Runs `call` after the calls before it, and gives its answer. When
   * `signal` is aborted before the turn comes, `call` never starts and the
   * answer is a rejection with the signal's reason.
   */
  run<T>(call: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    const start = () =>
      signal?.aborted ? Promise.reject<T>(signal.reason) : call();
    const next = this.#last.then(start, start);
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: the queue only waits for the call to settle; the caller gets the rejection from the call itself
    this.#last = next.catch(() => undefined);
    return next;
  }
}
