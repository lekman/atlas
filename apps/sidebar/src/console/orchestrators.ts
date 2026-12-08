import type { AgentRecord, OrchestratorMark } from "@atlas/ui/console";

import type { SidebarClient } from "../config";

/** The agent each client's configuration names to speak for it. */
export class Orchestrators {
  /**
   * Marks every agent of a client whose configuration names an orchestrator:
   * the agent of that name speaks for the client, and the rest do not, even
   * one named after the client. Agents of other clients keep no mark, so
   * the name rule in `isOrchestrator` decides for them.
   */
  static mark(
    agents: readonly AgentRecord[],
    clients: readonly SidebarClient[],
  ): OrchestratorMark[] {
    const named = new Map<string, string>();
    for (const c of clients)
      if (c.orchestrator?.trim())
        named.set(c.key, c.orchestrator.trim().toLowerCase());
    if (!named.size) return [...agents];
    return agents.map((a) => {
      const name = named.get(a.customer);
      return name === undefined
        ? a
        : { ...a, orchestrator: a.name.trim().toLowerCase() === name };
    });
  }
}
