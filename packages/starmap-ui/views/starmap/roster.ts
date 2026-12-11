import { type AgentStatus, type Dataset, ShipName } from "@atlas/core";

/** One ship in the fleet roster. */
export interface RosterRow {
  id: string;
  /** The agent's own name. */
  name: string;
  /** The name its ship flies under, when the agent chose one. */
  ship?: string;
  status: AgentStatus;
  /** The world's word for the status, as "underway". */
  word: string;
  /** The system it belongs to, by name. */
  system: string;
}

/** The ships under one status heading, when the roster groups them. */
export interface RosterGroup {
  status: AgentStatus;
  /** The world's word for the status, as the heading: "docked". */
  word: string;
  rows: RosterRow[];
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
        .map((a) => ({ a, ship: ShipName.of(a) }))
        .map(({ a, ship }) => ({
          id: a.id,
          name: a.name,
          ...(ship ? { ship } : {}),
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

  /** The rows to list: every row, or only those that are not idle. */
  static shown(rows: readonly RosterRow[], hideIdle: boolean): RosterRow[] {
    return hideIdle ? rows.filter((r) => r.status !== "idle") : [...rows];
  }

  /**
   * The list's height in pixels that shows the first `shown` ships whole,
   * with the headings above them when grouped; past that the list scrolls.
   * Each group is its heading, then its rows with `gap` between them.
   */
  static height(
    groups: readonly RosterGroup[] | null,
    size: { row: number; heading: number; gap: number; shown: number },
  ): number {
    const { row, heading, gap, shown } = size;
    if (!groups) return shown * row + (shown - 1) * gap;
    let left = shown;
    let height = 0;
    for (const group of groups) {
      if (left <= 0) break;
      const ships = Math.min(left, group.rows.length);
      height += heading + ships * row + (ships - 1) * gap;
      left -= ships;
    }
    return height;
  }

  /** Rows in roster order, under one heading per status, in the same order. */
  static groups(rows: readonly RosterRow[]): RosterGroup[] {
    const groups: RosterGroup[] = [];
    for (const row of rows) {
      const last = groups.at(-1);
      if (last?.status === row.status) last.rows.push(row);
      else groups.push({ status: row.status, word: row.word, rows: [row] });
    }
    return groups;
  }
}
