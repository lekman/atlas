/** Reads the event log. */
import { AtlasEvent } from "@atlas/core";
import { asc, desc, gt } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import * as schema from "./schema";

/** An event as stored, with its place in the log and the time it arrived. */
export interface StoredEvent {
  sequence: number;
  receivedAt: string;
  event: AtlasEvent;
}

/** A log row read back as a stored event, checked against the core schema. */
function toStored(row: typeof schema.events.$inferSelect): StoredEvent {
  return {
    sequence: row.sequence,
    receivedAt: row.receivedAt,
    event: AtlasEvent.parse(row.event),
  };
}

/** The newest events, newest first, up to `limit`. */
export function listRecentEvents(
  database: AtlasDatabase,
  limit = 2000,
): StoredEvent[] {
  return database
    .select()
    .from(schema.events)
    .orderBy(desc(schema.events.sequence))
    .limit(limit)
    .all()
    .map(toStored);
}

/** Events after `after` in the log, oldest first, up to `limit`. */
export function listEvents(
  database: AtlasDatabase,
  after = 0,
  limit = 200,
): StoredEvent[] {
  return database
    .select()
    .from(schema.events)
    .where(gt(schema.events.sequence, after))
    .orderBy(asc(schema.events.sequence))
    .limit(limit)
    .all()
    .map(toStored);
}
