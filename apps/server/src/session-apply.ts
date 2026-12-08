/**
 * Moves one agent to a session state: records a `status-change` event when
 * its status should change, the usage-limit signal when it enters the
 * `limited` state, and stores the state for the next poll.
 */
import { usageLimitNote } from "@atlas/collector";
import type { Agent } from "@atlas/core";

import * as schema from "./schema";
import type { SessionState } from "./schema";
import { reportLimit } from "./session-limit-signal";
import type { LiveSession } from "./session-live";
import { statusFor } from "./session-match";
import type { SessionReaderContext } from "./session-reader-context";
import { agentSessionState, type SessionRow } from "./session-state";

/** The state one agent moves to at one poll. */
export interface SessionChange {
  state: SessionState;
  /** Whether the agent is docked: it exists only for this session. */
  docked: boolean;
  /** The session's name in lower case. */
  sessionName: string;
  at: Date;
  /** The live session, when there is one. */
  live?: LiveSession;
}

/**
 * Moves an agent to a session state. The agent's status changes only when
 * the state changed since the last poll, and then only when its status
 * differs, or when it goes offline under another note.
 */
export function applySession(
  context: SessionReaderContext,
  agent: Agent,
  row: SessionRow | undefined,
  { state, docked, sessionName, at, live }: SessionChange,
): void {
  context.pending.set(
    agent.id,
    agentSessionState(context.agentStates?.get(agent.id), row, state, at, live),
  );
  const limit = state === "limited" ? (live?.usageLimit ?? null) : null;
  const target = {
    to: statusFor[state].to,
    text: limit
      ? usageLimitNote(limit, at, context.timeZone)
      : statusFor[state].text,
  };
  // A limited agent keeps its note current: the reset time can move.
  if (
    row &&
    row.lastState === state &&
    row.sessionName === sessionName &&
    (state !== "limited" || agent.note === target.text)
  )
    return;
  const entering = !row || row.lastState !== state;
  const noted = state === "offline" || state === "limited";
  if (
    (entering || state === "limited") &&
    (agent.status !== target.to || (noted && agent.note !== target.text))
  )
    context.connection?.record({
      type: "status-change",
      agentId: agent.id,
      to: target.to,
      text: target.text,
    });
  if (entering && limit && live)
    reportLimit(context, agent, live, limit, target.text);
  const offlineSince =
    state === "offline" ? (row?.offlineSince ?? at.toISOString()) : null;
  context.database
    .insert(schema.sessionAgents)
    .values({
      agentId: agent.id,
      docked,
      sessionName,
      lastState: state,
      offlineSince,
    })
    .onConflictDoUpdate({
      target: schema.sessionAgents.agentId,
      set: { sessionName, lastState: state, offlineSince },
    })
    .run();
}
