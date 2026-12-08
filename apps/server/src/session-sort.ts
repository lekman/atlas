/**
 * Sorts one poll's live sessions: the best session for each roster agent,
 * the best session for each unknown name, and how many matched or were
 * ambiguous. A session with no name is left out.
 */
import type { Agent } from "@atlas/core";

import type { LiveSession } from "./session-live";
import { matchSession, moreActive } from "./session-match";

/** One unknown session name: its most active session and the name as written. */
export interface UnknownSession {
  session: LiveSession;
  name: string;
}

/** The live sessions of one poll, sorted by the agent they speak for. */
export interface SortedSessions {
  /** The most active session of each roster agent, by agent id. */
  byAgent: Map<string, LiveSession>;
  /** The most active session of each name that matches no agent, by lower-case name. */
  unknown: Map<string, UnknownSession>;
  /** Sessions that matched one roster agent. */
  matched: number;
  /** Sessions that matched two agents equally. */
  ambiguous: number;
}

/** Sorts live sessions against the roster agents. */
export function sortSessions(
  roster: readonly Agent[],
  live: readonly LiveSession[],
): SortedSessions {
  const byAgent = new Map<string, LiveSession>();
  const unknown = new Map<string, UnknownSession>();
  let matched = 0;
  let ambiguous = 0;
  for (const session of live) {
    if (!session.name) continue;
    const match = matchSession(roster, session.name);
    if (match.ambiguous) {
      ambiguous++;
      continue;
    }
    if (match.agentId) {
      matched++;
      const current = byAgent.get(match.agentId);
      if (!current || moreActive(session, current))
        byAgent.set(match.agentId, session);
      continue;
    }
    const key = session.name.toLowerCase();
    const current = unknown.get(key);
    if (!current || moreActive(session, current.session))
      unknown.set(key, { session, name: session.name });
  }
  return { byAgent, unknown, matched, ambiguous };
}
