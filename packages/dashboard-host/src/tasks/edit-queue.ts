/**
 * dashboard_mcp.py's `_edit_lock`: edits to Dashboard.md and the task
 * database, each with the worklist read after it, run one at a time in the
 * order they came.
 */
export class EditQueue {
  private last: Promise<void> = Promise.resolve();

  /** Runs the work after every earlier piece has finished, and answers with its result. */
  run<T>(work: () => Promise<T>): Promise<T> {
    const next = this.last.then(work);
    this.last = next.then(
      () => undefined,
      () => undefined, // the caller has the failure; the queue only waits for it
    );
    return next;
  }
}
