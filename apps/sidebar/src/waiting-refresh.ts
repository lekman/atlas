import type { FeedOptions } from "@atlas/runtime";
import { isWaitingDoc, type WaitingDoc } from "@atlas/ui/sidebar";

/** How often Waiting on you reads the server while asks are open. */
export const OPEN_ASKS_MS = 60_000;

/** How often it reads the server while nothing waits. */
export const QUIET_MS = 5 * 60_000;

type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Tells every Waiting on you watch to read the server again now, as after
 * an answer or a dismiss, and says how often to read it otherwise.
 */
export class WaitingRefresh {
  /** Calls `listener` on each `notify`; returns the function that stops it. */
  static subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  /** Asks every watch to read the server again now. */
  static notify(): void {
    for (const listener of [...listeners]) listener();
  }

  /** Every minute while any ask is open, every five minutes otherwise. */
  static interval(openAsks: number): number {
    return openAsks > 0 ? OPEN_ASKS_MS : QUIET_MS;
  }

  /**
   * The watch of `waiting_on_you`, stored at `board/waiting` in the previous
   * page's shape (the answer plus `storedAt`) and rewritten only when the
   * items change, read at the interval for `openAsks`.
   */
  static feed(openAsks: number): FeedOptions<WaitingDoc> {
    return {
      server: "host:dashboard",
      tool: "waiting_on_you",
      path: "board/waiting",
      accept: (d) => (isWaitingDoc(d) ? d : null),
      signature: (d) => JSON.stringify(d.items),
      toStored: (d, now) => ({ ...d, storedAt: now.toISOString() }),
      watch: {
        refetchInterval: WaitingRefresh.interval(openAsks),
        cache: { staleTime: 60000, gcTime: 86400000 },
      },
    };
  }
}
