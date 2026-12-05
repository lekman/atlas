import type { Runtime } from "@atlas/runtime";
import { useEffect, useState } from "react";

import { LongPoll } from "./long-poll";

/** A count that moves on with each Herdr change, and a way to move it on by hand. */
export interface HerdrChanges {
  /** Moves on when a terminal's status changes, so the terminals are read again. */
  tick: number;
  /** Moves the count on, as after answering a terminal. */
  bump: () => void;
}

/**
 * Herdr's own events, through the dashboard host: `herdr_changes` answers
 * as soon as a terminal's status changes, and each answer moves the tick on.
 * A host without events, or none reachable, is asked again a minute later,
 * and the timed read of the terminals carries on alone.
 */
export function useHerdrChanges(runtime: Runtime): HerdrChanges {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    let seq = -1;
    void (async () => {
      while (alive) {
        try {
          const got = (await runtime.call(
            "host:dashboard",
            "herdr_changes",
            { since: seq, wait: 20 },
            { cache: false },
          )) as { seq?: unknown; following?: unknown } | null;
          if (!alive) return;
          if (typeof got?.seq !== "number" || got.following === false) {
            // No events here: the timed read carries on alone.
            await new Promise((done) => setTimeout(done, LongPoll.PAUSE));
            continue;
          }
          if (seq !== -1 && got.seq !== seq) setTick((n) => n + 1);
          seq = got.seq;
        } catch (error) {
          // An older host without herdr_changes, none reachable, or a call
          // Claude refused for the page's limit per minute.
          await new Promise((done) => setTimeout(done, LongPoll.pause(error)));
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [runtime]);
  return { tick, bump: () => setTick((n) => n + 1) };
}
