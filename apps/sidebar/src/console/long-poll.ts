/**
 * How long a long poll on the dashboard host (`herdr_changes`,
 * `atlas_events`) waits after a failed call before it asks again.
 */
export class LongPoll {
  /** The wait after a host that lacks the tool or cannot be reached, in milliseconds. */
  static readonly PAUSE = 60000;
  /**
   * The wait after Claude desktop refused the call for the page's limit
   * per minute, in milliseconds. The host was not asked and a refused call
   * spends none of the budget, so the poll asks again soon. A minute's
   * pause would stop the map's motion, or the terminals' updates, for a
   * minute after one refusal.
   */
  static readonly LIMITED = 5000;

  /** The wait after a call rejected with `error`. */
  static pause(error: unknown): number {
    return typeof error === "object" &&
      error !== null &&
      (error as { code?: unknown }).code === "rate_limited"
      ? LongPoll.LIMITED
      : LongPoll.PAUSE;
  }
}
