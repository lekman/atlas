/** Records what happens to a question as events, in the same transaction as its row. */
import type { AgentQuestion, AtlasEvent } from "@atlas/core";

import type { AtlasDatabase } from "./database";

/** Stores an event and streams it to every open view. */
export type RecordEvent = (
  event: AtlasEvent,
  afterCommit?: Array<() => void>,
) => unknown;

/** The event that says a question was answered, or that its answer arrived. */
export function questionEvent(
  question: AgentQuestion,
  phase: "answered" | "delivered",
): AtlasEvent {
  const address = question.session.address;
  const text =
    phase === "delivered"
      ? `Answer delivered to ${address}`
      : question.resolution === "withdrawn"
        ? `Withdrawn; telling ${address}`
        : question.resolution === "answered-elsewhere"
          ? `Answered in the client's own tools; telling ${address}`
          : `Answered; sending to ${address}`;
  return {
    type: "agent-question",
    questionId: question.id,
    phase,
    session: address,
    client: question.clientId,
    recordIds: question.taskId ? [question.taskId] : [],
    text,
  };
}

/**
 * Commits the row and its event together, and only then notifies the
 * streams. `write` returns how many rows it changed; none means no event.
 */
export function commitWithEvent(
  database: AtlasDatabase,
  record: RecordEvent,
  event: AtlasEvent,
  write: () => number,
): boolean {
  const afterCommit: Array<() => void> = [];
  const changed = database.transaction(() => {
    if (!write()) return false;
    record(event, afterCommit);
    return true;
  });
  for (const notify of afterCommit) notify();
  return changed;
}
