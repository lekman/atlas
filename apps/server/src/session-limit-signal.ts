/**
 * The usage-limit signal: when a session enters the `limited` state, one
 * `signal` event (source `claude`, kind `usage-limit`) is recorded and
 * `onUsageLimit` is called.
 */
import type { UsageLimit } from "@atlas/collector";
import type { Agent, UsageLimitSignalEvent } from "@atlas/core";

import type { LiveSession } from "./session-live";
import type { SessionReaderContext } from "./session-reader-context";

/** A session that has just entered the `limited` state, for the account-switch rule. */
export interface LimitedSession {
  /** The key of the signal recorded for it. */
  signalKey: string;
  agentId: string;
  account: string | null;
  /** The session's name as Claude Code has it, for restarting it under the same name. */
  sessionName: string;
  sessionId?: string;
  cwd?: string;
  pid: number;
  limit: UsageLimit;
}

/** Records the usage-limit signal for an agent's session, then tells the listener. */
export function reportLimit(
  context: SessionReaderContext,
  agent: Agent,
  live: LiveSession,
  limit: UsageLimit,
  text: string,
): void {
  const { connection } = context;
  if (!connection) return;
  const client =
    connection.dataset().groups.find((group) => group.id === agent.groupId)
      ?.clientId ?? null;
  const signalKey = `claude:usage-limit:${live.sessionId ?? live.pid}:${limit.at}`;
  const signal: UsageLimitSignalEvent = {
    type: "signal",
    source: "claude",
    key: signalKey,
    kind: "usage-limit",
    event: "limit_reached",
    agentId: agent.id,
    account: live.account,
    limitKind: limit.kind,
    resetsAt: limit.resetsAt,
    client,
    recordIds: [agent.id],
    at: limit.at,
    text,
  };
  connection.record(signal);
  try {
    context.onUsageLimit?.(
      {
        signalKey,
        agentId: agent.id,
        account: live.account,
        sessionName: live.name ?? agent.name,
        ...(live.sessionId ? { sessionId: live.sessionId } : {}),
        ...(live.cwd ? { cwd: live.cwd } : {}),
        pid: live.pid,
        limit,
      },
      connection,
    );
  } catch {
    context.log("sessions: the usage-limit listener failed");
  }
}
