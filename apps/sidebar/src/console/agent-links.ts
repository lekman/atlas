import type { AgentRecord } from "@atlas/ui/console";
import type { WaitingItem, WorkItem } from "@atlas/ui/sidebar";

import { BeamSignals } from "./beam-signals";

/** How tasks, asks and agents point at each other: a task's claim names an agent, an agent's refs name tasks, an ask names its agent. */
export class AgentLinks {
  /** The agent a task's claim names: by id, by name, or as a docked session. */
  static forClaim(
    agents: readonly AgentRecord[] | null,
    claim: string | undefined,
  ): AgentRecord | null {
    if (!claim) return null;
    const key = claim.trim().toLowerCase();
    const slug = key.replace(/[^a-z0-9]+/g, "-");
    return (
      agents?.find(
        (a) =>
          a.id === key ||
          a.id === slug ||
          a.id === `session-${slug}` ||
          a.name.trim().toLowerCase() === key,
      ) ?? null
    );
  }

  /** The task a ref names, never a meeting. */
  static task(items: readonly WorkItem[], ref: string): WorkItem | null {
    return items.find((t) => t.ref === ref && !t.meeting) ?? null;
  }

  /**
   * The agent an ask in Beam came from: for a Herdr ask the agent whose
   * terminal waits, by address; for any other ask the agent that asked, as
   * Beam's signals find it. Null when none is known for certain.
   */
  static forAsk(
    agents: readonly AgentRecord[] | null,
    item: WaitingItem,
    client: string | null,
  ): AgentRecord | null {
    if (!agents) return null;
    const address = item.herdr?.address;
    if (address)
      return (
        agents.find((a) => a.herdr?.some((t) => t.address === address)) ?? null
      );
    if (item.kind === "task") return null;
    return BeamSignals.askingAgent(item.worker, agents, client);
  }
}
