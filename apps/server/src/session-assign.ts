// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * Applies one read's live sessions to the agents: forgets docked agents that
 * have gone, docks unknown sessions, then moves every roster agent and every
 * docked agent to its session's state.
 */
import { type Dataset, isVessel } from "@atlas/core";

import { applySession } from "./session-apply";
import { dockUnknown, forgetGone, type Unknown } from "./session-dock-pass";
import type { LiveSession } from "./session-live";
import { stateOf } from "./session-match";
import type { SessionReaderContext } from "./session-reader-context";
import { sortSessions } from "./session-sort";
import { sessionRows, type SessionRow } from "./session-state";

/** What one applied read counted, for health. */
export interface AppliedCounts {
  matched: number;
  unknownDocked: number;
  ambiguous: number;
  error: string | null;
}

/** Docked agents follow their session by name. Returns how many have one live. */
function applyDocked(
  context: SessionReaderContext,
  dataset: Dataset,
  stored: ReadonlyMap<string, SessionRow>,
  unknown: Unknown,
  at: Date,
): number {
  const agents = new Map(dataset.agents.map((agent) => [agent.id, agent]));
  let unknownDocked = 0;
  for (const row of stored.values()) {
    if (!row.docked) continue;
    const agent = agents.get(row.agentId);
    if (!agent) continue;
    const entry = unknown.get(row.sessionName);
    if (entry) unknownDocked++;
    applySession(context, agent, row, {
      state: entry ? stateOf(entry.session) : "offline",
      docked: true,
      sessionName: row.sessionName,
      at,
      ...(entry ? { live: entry.session } : {}),
    });
  }
  return unknownDocked;
}

/** Applies live sessions to the agents. Throws when not connected. */
export function applyRead(
  context: SessionReaderContext,
  live: readonly LiveSession[],
  at: Date,
): AppliedCounts {
  const { connection, database } = context;
  if (!connection) throw new Error("not connected");
  context.pending = new Map();
  let dataset = connection.dataset();
  let stored = sessionRows(database);
  const dockedIds = new Set(
    [...stored.values()].filter((row) => row.docked).map((row) => row.agentId),
  );
  const roster = dataset.agents.filter(
    (agent) => !isVessel(agent) && !dockedIds.has(agent.id),
  );
  const sorted = sortSessions(roster, live);
  const forgot = forgetGone(context, roster, stored, sorted.unknown, at);
  const docking = dockUnknown(context, connection, dataset, sorted.unknown);
  const changed = forgot || docking.changed;
  if (changed) {
    dataset = connection.dataset();
    stored = sessionRows(database);
  }
  // Roster agents: their best live session, or offline once seen.
  for (const agent of roster) {
    const session = sorted.byAgent.get(agent.id);
    const row = stored.get(agent.id);
    if (session)
      applySession(context, agent, row, {
        state: stateOf(session),
        docked: false,
        sessionName: (session.name ?? "").toLowerCase(),
        at,
        live: session,
      });
    else if (row && !row.docked)
      applySession(context, agent, row, {
        state: "offline",
        docked: false,
        sessionName: row.sessionName,
        at,
      });
  }
  const unknownDocked = applyDocked(
    context,
    dataset,
    stored,
    sorted.unknown,
    at,
  );
  context.agentStates = context.pending;
  if (changed) for (const listener of context.listeners) listener();
  return {
    matched: sorted.matched,
    unknownDocked,
    ambiguous: sorted.ambiguous,
    error: docking.error,
  };
}
