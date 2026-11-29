import type { Runtime } from "@atlas/runtime";

import { useFeed } from "../useFeed";
import { FailureWords } from "./failure-words";
import { StoredDocuments } from "./stored-documents";

/**
 * The Map: Atlas's dataset through the dashboard host, read only while the
 * Map is open, every 15 seconds. Not stored: it is large.
 */
export function useMapFeed(runtime: Runtime, open: boolean) {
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
  return {
    dataset: feed.data?.dataset ?? null,
    note: FailureWords.orUnreachable(
      feed,
      "The map comes from the dashboard server on your Mac, and this device can't reach it.",
    ),
    /** The system an Atlas client belongs to, or null. */
    systemOf: (clientId: string) => feed.data?.systems?.[clientId] ?? null,
  };
}
