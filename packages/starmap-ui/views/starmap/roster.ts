import type { AgentStatus, Dataset } from "@atlas/core";

/** One ship in the fleet roster. */
export interface RosterRow {
  id: string;
  name: string;
  status: AgentStatus;
  /** The world's word for the status, as "underway". */
  word: string;
  /** The system it belongs to, by name. */
  system: string;
}

/** The rows of the fleet roster: every agent that is not a small craft, in the system in scope, the ones that need the reader first. */
export class Roster {
  /** Waiting and blocked first, then working, watching and idle; by name within each. */
  static rows(
    dataset: Dataset,
    words: Readonly<Record<AgentStatus, string>>,
    scope: string | null = null,
  ): RosterRow[] {
    const order: AgentStatus[] = [
      "waiting",
      "blocked",
      "error",
      "running",
      "watching",
      "idle",
    ];
    const clientOf = new Map(dataset.groups.map((g) => [g.id, g.clientId]));
    const nameOf = new Map(dataset.clients.map((c) => [c.id, c.name]));
    return (
      dataset.agents
        // A scope keeps the roster to the system the camera shows.
        .filter(
          (a) => !a.parentId && (!scope || clientOf.get(a.groupId) === scope),
        )
        .map((a) => ({
          id: a.id,
          name: a.name,
          status: a.status,
          word: words[a.status],
          system: nameOf.get(clientOf.get(a.groupId) ?? "") ?? "",
        }))
        .sort(
          (a, b) =>
            order.indexOf(a.status) - order.indexOf(b.status) ||
            a.name.localeCompare(b.name),
        )
    );
  }
}
