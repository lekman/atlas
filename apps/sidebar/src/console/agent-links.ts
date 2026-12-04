import type { AgentRecord } from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";

/** How tasks and agents point at each other: a task's claim names an agent, an agent's refs name tasks. */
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
}
