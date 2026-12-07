import type { Runtime } from "@atlas/runtime";
import type { HerdrTerminal } from "@atlas/ui/console";
import { MapHerdr } from "@atlas/ui/console/map-herdr";
import { useMemo } from "react";

import { useFeed } from "../useFeed";
import { FailureWords } from "./failure-words";
import { StoredDocuments } from "./stored-documents";

/**
 * The Map: Atlas's dataset through the dashboard host, read only while the
 * Map is open, every 15 seconds, with Herdr's statuses laid over its agents.
 * Not stored: it is large.
 */
export function useMapFeed(
  runtime: Runtime,
  open: boolean,
  terminals: readonly HerdrTerminal[] = [],
) {
  const feed = useFeed(
    runtime,
    open
      ? {
          server: "host:dashboard",
          tool: "atlas_map",
          accept: StoredDocuments.map,
          watch: {
            refetchInterval: 15000,
            cache: { staleTime: 10000, gcTime: 600000 },
          },
        }
      : null,
    "The dashboard host",
    open ? "map" : "",
  );
  // Herdr sees sessions live, so its statuses win on the Map; each Herdr
  // change reads the terminals again and moves the ships within a second.
  const raw = feed.data?.dataset ?? null;
  const dataset = useMemo(
    () => (raw ? MapHerdr.overlay(raw, terminals) : null),
    [raw, terminals],
  );
  return {
    dataset,
    /** The last Atlas event the first reading included, or null before it. */
    sequence: feed.data?.sequence ?? null,
    note: FailureWords.orUnreachable(
      feed,
      "The map comes from the dashboard server on your Mac, and this device can't reach it.",
    ),
    /** The stats cards' figures, or null when the host sent none it could read. */
    stats: feed.data?.stats ?? null,
    /** Today in Commander's day report, or null when there is none. */
    day: feed.data?.day ?? null,
    /** The system an Atlas client belongs to, or null. */
    systemOf: (clientId: string) => feed.data?.systems?.[clientId] ?? null,
  };
}
