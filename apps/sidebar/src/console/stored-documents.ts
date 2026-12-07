import type { Dataset } from "@atlas/core";
import type { DayView, MapStatsView } from "@atlas/starmap-ui";

import { MapDayReader } from "./map-day";
import { MapStatsReader } from "./map-stats";

/** The map tool's answer: a dataset and each Atlas client's system key. */
export interface MapDocument {
  dataset: Dataset;
  systems?: Record<string, string>;
  /** The last Atlas event the dataset includes, so the map can ask for what came after it. */
  sequence?: number | null;
  fetchedAt?: string;
  /** The stats cards' figures; null when the host sent none, or sent them in a shape the cards do not know. */
  stats?: MapStatsView | null;
  /** Today in Commander's day report; null when the host sent none the cards can draw. */
  day?: DayView | null;
}

/** The calendar sync's stored document, as far as the console reads it. */
export interface EventsDocument {
  syncedAt?: string;
  items?: unknown;
}

/**
 * Readers for the documents the console takes from the store and the
 * dashboard host. Each returns null for a value it does not recognise.
 */
export class StoredDocuments {
  /** A stored sync document's time, from its `syncedAt`. */
  static syncedAt(value: unknown): string | null {
    const at = (value as { syncedAt?: unknown } | null)?.syncedAt;
    return typeof at === "string" ? at : null;
  }

  /** The calendar sync's document, for any object. */
  static events(value: unknown): EventsDocument | null {
    return typeof value === "object" && value !== null
      ? (value as EventsDocument)
      : null;
  }

  /**
   * The map tool's answer, when its dataset has every list the map draws.
   * Its stats and its day are checked apart, so either in a shape the
   * cards do not know becomes null and the map still draws.
   */
  static map(value: unknown): MapDocument | null {
    const doc = value as Partial<MapDocument> | null;
    const d = doc?.dataset as Partial<Dataset> | undefined;
    const drawable =
      d &&
      Array.isArray(d.clients) &&
      Array.isArray(d.groups) &&
      Array.isArray(d.agents) &&
      Array.isArray(d.workstreams) &&
      Array.isArray(d.items);
    if (!drawable) return null;
    const map = doc as MapDocument;
    return {
      ...map,
      stats: MapStatsReader.read(map.stats),
      day: MapDayReader.read(map.day),
    };
  }
}
