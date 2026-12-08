/** When Radar last opened, and the pack read's failure at that moment. */
export interface FinanceOpening {
  /** Whether Radar is open. */
  open: boolean;
  /** When it last opened, in epoch milliseconds; 0 before it ever has. */
  at: number;
  /** The read's failure as it was then, so a new one counts as an answer. */
  failure: unknown;
}

/**
 * Whether Finance shows figures from before Radar last opened. The pack's
 * read stops while Radar is closed and keeps what it last had, so on
 * reopening the figures wait for the new read and say so.
 */
export class FinanceRefresh {
  /**
   * When Radar last opened, and the read's failure at that moment. It
   * changes in the render where `open` turns true, so that very render
   * already counts what it shows as from before; it stays as it was while
   * Radar is open or closed.
   */
  static opening(
    last: FinanceOpening,
    open: boolean,
    now: number,
    failure: unknown,
  ): FinanceOpening {
    if (open === last.open) return last;
    return open ? { open, at: now, failure } : { ...last, open };
  }

  /**
   * Whether what Finance shows comes from before Radar last opened: Radar
   * is open, and no read has answered since, with a pack (a later read
   * time) or a failure (a new one). The figures then wait for the new read
   * and say so, and an old failure is not shown as the new read's.
   */
  static refreshing(
    open: boolean,
    read: { liveAt?: number | null; failure: unknown },
    opening: FinanceOpening,
  ): boolean {
    return (
      open &&
      (read.liveAt ?? 0) < opening.at &&
      read.failure === opening.failure
    );
  }
}
