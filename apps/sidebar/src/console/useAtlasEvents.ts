import type { AtlasEvent } from "@atlas/core";
import type { Runtime } from "@atlas/runtime";
import { useEffect, useRef, useState } from "react";

import { LongPoll } from "./long-poll";

/** One Atlas event as the map receives it: its place in the log, when the server took it, and the event. */
export interface MapEvent {
  sequence: number;
  receivedAt: string;
  event: AtlasEvent;
}

/** The most events kept for the log; the engine takes each one once. */
const KEEP = 50;

/**
 * Atlas's events for the map, through the dashboard host: while the Map is
 * open, `atlas_events` waits for events after the last one seen, starting
 * from the sequence the map's dataset included. That sequence only starts
 * the cursor: a later map reading moves it on, so it never restarts the
 * wait or drops a batch already asked for. A host without the tool, or
 * none reachable, is asked again a minute later, and the map's 15-second
 * reading carries on alone.
 */
export function useAtlasEvents(
  runtime: Runtime,
  open: boolean,
  start: number | null,
): readonly MapEvent[] {
  const [events, setEvents] = useState<readonly MapEvent[]>([]);
  const first = useRef(start);
  first.current = start;
  const ready = start !== null;
  useEffect(() => {
    if (!open || !ready || first.current === null) return;
    let alive = true;
    let after = first.current;
    void (async () => {
      while (alive) {
        try {
          const got = (await runtime.call(
            "host:dashboard",
            "atlas_events",
            { after, wait: 20 },
            { cache: false },
          )) as {
            events?: unknown;
            last?: unknown;
          } | null;
          if (!alive) return;
          if (typeof got?.last !== "number" || !Array.isArray(got.events))
            throw new Error("not an answer");
          after = got.last;
          const fresh = (got.events as MapEvent[]).filter(
            (e) => typeof e?.sequence === "number" && e.event,
          );
          if (fresh.length) setEvents((all) => [...all, ...fresh].slice(-KEEP));
        } catch (error) {
          // An older host without atlas_events, none reachable, or a call
          // Claude refused for the page's limit per minute.
          await new Promise((done) => setTimeout(done, LongPoll.pause(error)));
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [runtime, open, ready]);
  return events;
}
