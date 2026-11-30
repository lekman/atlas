import type { Agent } from "@atlas/core";

import type { UnknownClaim, UnknownClaimers } from "./types";

/** Which agent a claim names, and what is said about claims that name nobody. */
export class Claimants {
  /**
   * The agent a claim names. `claimedBy` is trimmed and matched without
   * regard to case against each agent's id, then its name. An id match wins
   * over name matches; several name matches and no id match name nobody.
   */
  static of(
    agents: readonly Agent[],
    claimedBy: string,
  ): { agentId?: string; ambiguous: boolean } {
    const key = claimedBy.trim().toLowerCase();
    if (key === "") return { ambiguous: false };
    const byId = agents.filter((agent) => agent.id.toLowerCase() === key);
    const byName = agents.filter(
      (agent) => agent.name.trim().toLowerCase() === key,
    );
    const matches = new Set([...byId, ...byName].map((agent) => agent.id));
    const ambiguous = matches.size > 1;
    if (byId[0]) return { agentId: byId[0].id, ambiguous };
    if (byName.length === 1 && byName[0])
      return { agentId: byName[0].id, ambiguous };
    return { ambiguous };
  }

  /** How many unknown claims there are among `claims`, and the distinct names, sorted. */
  static summarise(claims: readonly UnknownClaim[]): UnknownClaimers {
    return {
      count: claims.length,
      names: [...new Set(claims.map((claim) => claim.claimedBy))].sort(),
    };
  }
}

/** The agent a claim names; see `Claimants.of`. */
export const claimantOf = (
  agents: readonly Agent[],
  claimedBy: string,
): { agentId?: string; ambiguous: boolean } => Claimants.of(agents, claimedBy);

/** Unknown claims counted and named; see `Claimants.summarise`. */
export const summariseUnknownClaims = (
  claims: readonly UnknownClaim[],
): UnknownClaimers => Claimants.summarise(claims);
