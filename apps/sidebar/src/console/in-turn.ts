/**
 * Calls that wait their turn: each starts only once every call started
 * before it has settled. The Session view reads a terminal through one
 * of these, so a poller started again (the page shown again, Plan and
 * back, another agent) never has two host reads out at once.
 */
export class InTurn {
  #last: Promise<unknown> = Promise.resolve();

  /** Runs `call` after the calls before it, and gives its answer. */
  run<T>(call: () => Promise<T>): Promise<T> {
    const next = this.#last.then(call, call);
    this.#last = next.catch(() => undefined);
    return next;
  }
}
