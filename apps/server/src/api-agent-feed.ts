/**
 * `GET /api/agents/<id>/feed`: what one agent reported and asked, newest
 * first. Its own status reports (done, error, waiting, with its note) come
 * from the event log, and its questions with their state. The session
 * reader's automatic notes are left out.
 */
import type { QuestionService } from "./agent-questions";
import { addressesOf } from "./api-agents";
import { everything } from "./api-questions";
import type { AtlasDatabase } from "./database";
import { listRecentEvents, readDataset } from "./store";

/** One agent's feed: `/api/agents/<id>/feed`. */
export const agentFeedPath = /^\/api\/agents\/([a-z0-9][a-z0-9-]*)\/feed$/;

/** The notes the session reader writes itself; a feed shows only what agents say. */
const automaticNotes = new Set([
  "Session busy",
  "Session waiting on you",
  "Session idle",
  "Session offline",
  "Usage limit reached",
]);

/** One agent's feed: at most 40 status reports, then its questions, 50 in all. */
export function agentFeed(
  database: AtlasDatabase,
  questions: QuestionService,
  agentId: string,
) {
  const agent = readDataset(database).agents.find((a) => a.id === agentId);
  if (!agent) return { agentId, items: [] };
  const names = addressesOf(agent);
  const items: Array<Record<string, unknown>> = [];
  for (const stored of listRecentEvents(database, 3000)) {
    const event = stored.event;
    if (
      event.type === "status-change" &&
      event.agentId === agentId &&
      !automaticNotes.has(event.text) &&
      !/^Usage limit/.test(event.text)
    )
      items.push({
        kind: "status",
        to: event.to,
        text: event.text,
        ...(event.detail ? { detail: event.detail } : {}),
        at: stored.receivedAt,
        sequence: stored.sequence,
      });
    if (items.length >= 40) break;
  }
  for (const q of questions.list({}, everything)) {
    if (!names.has(q.session.address)) continue;
    items.push({
      kind: "question",
      id: q.id,
      title: q.title,
      state: q.state,
      at: q.askedAt,
      ...(q.answeredAt ? { answeredAt: q.answeredAt } : {}),
      ...(q.answers
        ? { answer: Object.values(q.answers).join("; ").slice(0, 300) }
        : {}),
    });
  }
  items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return { agentId, items: items.slice(0, 50) };
}
