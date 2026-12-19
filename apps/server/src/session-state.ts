// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * An agent's session state: the row the reader stores for each agent that
 * follows a session, and the state `agentSessions` reports for it.
 */
import type { AtlasDatabase } from "./database";
import * as schema from "./schema";
import type { SessionState } from "./schema";
import type { Session } from "./session-file";

/** The stored row for an agent that follows a session. */
export type SessionRow = typeof schema.sessionAgents.$inferSelect;

/** Every stored row, by agent id. */
export function sessionRows(database: AtlasDatabase): Map<string, SessionRow> {
  return new Map(
    database
      .select()
      .from(schema.sessionAgents)
      .all()
      .map((row) => [row.agentId, row]),
  );
}

/** An agent's session state as the reader last applied it, and since when. */
export interface AgentSessionState {
  state: SessionState;
  /**
   * When the session entered the state, ISO 8601: Claude Code's own change
   * time for a live session when it gives one, the time the session was
   * first seen gone for `offline`, and otherwise the poll that first saw it.
   */
  since: string;
  /** The live session's activity, for a view of what the agent does. */
  activity?: {
    /** When the session started, ISO 8601. */
    startedAt?: string;
    toolCalls?: number;
    /** When its latest tool call ran, ISO 8601. */
    lastCallAt?: string;
  };
}

/** Milliseconds since 1970 as ISO 8601, or `undefined` when not set. */
function iso(ms: number | undefined): string | undefined {
  return ms && ms > 0 ? new Date(ms).toISOString() : undefined;
}

/** A live session's start, tool calls and latest call, where it gives them. */
function activityOf(live: Session): AgentSessionState["activity"] {
  return {
    ...(iso(live.startedAt) ? { startedAt: iso(live.startedAt)! } : {}),
    ...(live.toolCalls !== undefined ? { toolCalls: live.toolCalls } : {}),
    ...(iso(live.lastCallAt) ? { lastCallAt: iso(live.lastCallAt)! } : {}),
  };
}

/**
 * The state to report for an agent entering `state` at `at`, given what the
 * last read reported (`previous`), its stored row and its live session.
 */
export function agentSessionState(
  previous: AgentSessionState | undefined,
  row: SessionRow | undefined,
  state: SessionState,
  at: Date,
  live?: Session,
): AgentSessionState {
  let since: string;
  if (state === "offline")
    since =
      (row?.lastState === "offline" ? row.offlineSince : null) ??
      at.toISOString();
  else if (live && live.status === state && live.statusUpdatedAt > 0)
    since = new Date(live.statusUpdatedAt).toISOString();
  else since = previous?.state === state ? previous.since : at.toISOString();
  const activity = live && state !== "offline" ? activityOf(live) : undefined;
  return {
    state,
    since,
    ...(activity && Object.keys(activity).length ? { activity } : {}),
  };
}
