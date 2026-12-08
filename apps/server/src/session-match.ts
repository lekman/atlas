/**
 * Which agent a session speaks for, which of several sessions wins, and the
 * agent status each session state shows.
 */
import type { UsageLimit } from "@atlas/collector";
import type { Agent, AgentStatus } from "@atlas/core";

import type { SessionState } from "./schema";
import type { Session } from "./session-file";

/** How a session name matched the agents. */
export interface SessionMatch {
  agentId?: string;
  ambiguous: boolean;
}

/**
 * The agent a session name names. Exact (the id or name, without regard to
 * case) beats prefix (the id or name followed by "-"), and a longer prefix
 * beats a shorter one. Two agents matching equally well name nobody.
 */
export function matchSession(
  agents: readonly Agent[],
  sessionName: string,
): SessionMatch {
  const key = sessionName.trim().toLowerCase();
  if (key === "") return { ambiguous: false };
  // A score per agent: exact is above every prefix, and a prefix scores its length.
  const exact = Number.MAX_SAFE_INTEGER;
  let best = 0;
  let winners = new Set<string>();
  for (const agent of agents) {
    let score = 0;
    for (const candidate of [agent.id, agent.name.trim()]) {
      const lower = candidate.toLowerCase();
      if (lower === "") continue;
      if (key === lower) score = exact;
      else if (key.startsWith(`${lower}-`))
        score = Math.max(score, lower.length);
    }
    if (score === 0) continue;
    if (score > best) {
      best = score;
      winners = new Set([agent.id]);
    } else if (score === best) winners.add(agent.id);
  }
  if (winners.size === 1) return { agentId: [...winners][0], ambiguous: false };
  return { ambiguous: winners.size > 1 };
}

/** A session and what its transcript says about a usage limit. */
export type RankedSession = Session & { usageLimit?: UsageLimit | null };

/** A live session's state: `limited` while a usage limit holds, else Claude Code's own. */
export function stateOf(
  session: RankedSession,
): Exclude<SessionState, "offline"> {
  return session.usageLimit ? "limited" : session.status;
}

const activity: Record<Exclude<SessionState, "offline">, number> = {
  busy: 4,
  waiting: 3,
  limited: 2,
  idle: 1,
};

/**
 * Whether `left` is more active than `right`: busy, then waiting, then
 * limited, then idle, then the latest change.
 */
export function moreActive(left: RankedSession, right: RankedSession): boolean {
  const difference = activity[stateOf(left)] - activity[stateOf(right)];
  if (difference !== 0) return difference > 0;
  return left.statusUpdatedAt > right.statusUpdatedAt;
}

/** An agent status for each session state, and the note that goes with it. */
export const statusFor: Record<
  SessionState,
  { to: AgentStatus; text: string }
> = {
  busy: { to: "running", text: "Session busy" },
  waiting: { to: "waiting", text: "Session waiting on you" },
  limited: { to: "blocked", text: "Usage limit reached" },
  idle: { to: "idle", text: "Session idle" },
  offline: { to: "idle", text: "Session offline" },
};
