/**
 * Adds an event to the log and writes its effect in the same transaction,
 * so the log and the records never disagree.
 */
import { AtlasEvent } from "@atlas/core";

import type { AtlasDatabase } from "./database";
import * as schema from "./schema";
import { applyEffect } from "./store-effects";
import type { StoredEvent } from "./store-events";
import type { Overlay } from "./store-read";

/**
 * Checks an event, writes its effect and adds it to the log. Returns the
 * event as stored, with its place in the log. A launch is checked against
 * the dataset with `overlay` laid over it, so a vessel may work on a task
 * that only the task database holds.
 */
export function appendEvent(
  database: AtlasDatabase,
  input: unknown,
  now: Date = new Date(),
  overlay?: Overlay,
): StoredEvent {
  const event = AtlasEvent.parse(input);
  return database.transaction((transaction) => {
    applyEffect(transaction, event, overlay);
    const receivedAt = now.toISOString();
    const [row] = transaction
      .insert(schema.events)
      .values({ receivedAt, type: event.type, event })
      .returning({ sequence: schema.events.sequence })
      .all();
    if (!row) throw new Error("the event was not stored");
    return { sequence: row.sequence, receivedAt, event };
  });
}
