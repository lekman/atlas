import type { Dataset } from "@atlas/core";

/** The map tool's answer: a dataset and each Atlas client's system key. */
export interface MapDocument {
  dataset: Dataset;
  systems?: Record<string, string>;
  /** The last Atlas event the dataset includes, so the map can ask for what came after it. */
  sequence?: number | null;
  fetchedAt?: string;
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

  /** The map tool's answer, when its dataset has every list the map draws. */
  static map(value: unknown): MapDocument | null {
    const doc = value as Partial<MapDocument> | null;
    const d = doc?.dataset as Partial<Dataset> | undefined;
    return d &&
      Array.isArray(d.clients) &&
      Array.isArray(d.groups) &&
      Array.isArray(d.agents) &&
      Array.isArray(d.workstreams) &&
      Array.isArray(d.items)
      ? (doc as MapDocument)
      : null;
  }
}
