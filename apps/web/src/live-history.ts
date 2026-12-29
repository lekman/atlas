/** The events a live link keeps, to lay over a reloaded snapshot. */
import { type AtlasEvent, applyEvent } from "@atlas/core";

import type { Snapshot } from "./live";

/** How many received events the link keeps for `catchUp`. */
const keptEvents = 200;

/**
 * The events this page received, kept for `catchUp`. A snapshot older than
 * an event already dropped asks for one reload, and a second stale snapshot
 * only warns, so the page never reloads in a loop.
 */
export function eventHistory(
  onProblem: (message: string) => void,
  onRefresh?: () => void,
) {
  const received: { sequence: number; event: AtlasEvent }[] = [];
  let evictedThrough = 0;
  let retryingGap = false;
  return {
    add(sequence: number, event: AtlasEvent) {
      received.push({ sequence, event });
      if (received.length > keptEvents)
        evictedThrough = received.shift()?.sequence ?? evictedThrough;
    },
    /** `pending` are this page's events the server has not echoed yet; they lie on top. */
    catchUp(snapshot: Snapshot, pending: readonly AtlasEvent[] = []) {
      if (snapshot.sequence < evictedThrough) {
        if (!retryingGap) {
          retryingGap = true;
          onRefresh?.();
        } else {
          onProblem("the reloaded dataset is still behind the event stream");
          retryingGap = false;
        }
        return undefined;
      }
      retryingGap = false;
      evictedThrough = 0;
      while (received[0] && received[0].sequence <= snapshot.sequence)
        received.shift();
      const caughtUp = received.reduce(
        (dataset, { event }) => applyEvent(dataset, event),
        snapshot.dataset,
      );
      return pending.reduce(
        (dataset, event) => applyEvent(dataset, event),
        caughtUp,
      );
    },
  };
}
