/**
 * Which agents wait on the reader because their Herdr terminal finished a
 * turn that ends with a To do list or a Decide table. Read from the
 * dashboard host's `herdr_agents` answer, which lists the terminals of
 * every machine Herdr links. Only counts leave this file; the items' words
 * stay in the sessions.
 */
import {
  HerdrAskReader,
  HerdrJoin,
  type Agent,
  type HerdrPlace,
} from "@atlas/core";

/** A terminal as `herdr_agents` lists it, with what the reader needs. */
export interface HerdrListed extends HerdrPlace {
  agent: string | null;
  status: string | null;
  lastSaid: { text?: unknown } | null;
}

/** One agent's hold: the fixed note it shows, and the machine of the terminal that holds. */
export interface HerdrHold {
  note: string;
  machine: string | null;
}

/** What one poll found: each agent that holds, each agent with a working terminal, and the machines that answered. */
export interface HerdrFinding {
  holds: Map<string, HerdrHold>;
  working: Set<string>;
  reachable: Set<string>;
}

const OURS = /^Waiting on you: \d+ items? in its (?:To do list|Decide table)$/;

const text = (value: unknown) => (typeof value === "string" ? value : null);

/** Reads the terminals and the machines that answered, and joins them to agents. */
export class HerdrHolds {
  /** The fixed note for `count` items under a To do list or a Decide table. */
  static note(count: number, kind: "do" | "decide"): string {
    const items = count === 1 ? "1 item" : `${count} items`;
    return `Waiting on you: ${items} in its ${kind === "do" ? "To do list" : "Decide table"}`;
  }

  /** Whether a note is one this reader sets. */
  static isOurs(note: string): boolean {
    return OURS.test(note);
  }

  /** The terminals and answering machines in a `herdr_agents` answer, or null when it is not one. */
  static read(
    answer: unknown,
  ): { terminals: HerdrListed[]; reachable: Set<string> } | null {
    const doc = (answer as { structuredContent?: unknown } | null)
      ?.structuredContent as Record<string, unknown> | undefined;
    if (!doc || !Array.isArray(doc.terminals)) return null;
    const terminals = doc.terminals
      .filter((t): t is Record<string, unknown> => !!t && typeof t === "object")
      .filter((t) => typeof t.address === "string")
      .map((t) => ({
        address: t.address as string,
        machine: text(t.machine),
        space: text(t.space),
        folder: text(t.folder),
        tab: text(t.tab),
        agent: text(t.agent),
        status: text(t.status),
        lastSaid: (t.lastSaid as HerdrListed["lastSaid"]) ?? null,
      }));
    const reachable = new Set<string>(
      [doc.local, ...terminals.map((t) => t.machine)].filter(
        (m): m is string => typeof m === "string",
      ),
    );
    for (const machine of Array.isArray(doc.machines) ? doc.machines : [])
      if (machine?.state !== "connected" && typeof machine?.name === "string")
        reachable.delete(machine.name);
    return { terminals, reachable };
  }

  /** Each agent that holds, and each agent with a working terminal. */
  static find(
    terminals: readonly HerdrListed[],
    reachable: Set<string>,
    agents: readonly Agent[],
  ): HerdrFinding {
    const holds = new Map<string, HerdrHold>();
    const working = new Set<string>();
    const counts = new Map<string, { do: number; decide: number }>();
    for (const t of terminals) {
      if (!t.agent) continue;
      const agent = HerdrJoin.agentFor(t, agents, () => true);
      if (!agent) continue;
      if (t.status === "working") working.add(agent.id);
      if (t.status !== "done") continue;
      const asks = HerdrAskReader.read(text(t.lastSaid?.text));
      if (!asks) continue;
      const count = counts.get(agent.id) ?? { do: 0, decide: 0 };
      count[asks.kind] += asks.items.length;
      counts.set(agent.id, count);
      holds.set(agent.id, {
        note: count.do
          ? HerdrHolds.note(count.do, "do")
          : HerdrHolds.note(count.decide, "decide"),
        machine: t.machine,
      });
    }
    return { holds, working, reachable };
  }
}
