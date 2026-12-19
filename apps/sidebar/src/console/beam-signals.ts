// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { AgentRecord } from "@atlas/ui/console";

import type { BeamRow } from "./beam-rows";

/** Why an ask is over though its source still lists it. */
export type OverReason = "session-ended" | "session-restarted";

/** A name in the form a session address takes: lower-case words joined by hyphens. */
const address = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

/**
 * Which asks are provably over though their source still lists them. Atlas
 * keeps a question open until someone answers or closes it there, so a
 * question whose session ended, or answered in the terminal, stays open.
 * The Map's Beams leaves these out; nothing is answered or closed, and Beam
 * still lists them.
 *
 * Herdr's asks need no rule here: they are read from the terminals each
 * time, so one leaves when its terminal closes or stops waiting.
 */
export class BeamSignals {
  /**
   * The agent whose session asked: its id, its name, or its id without
   * `session-` equals the asker in address form, as the server counts an
   * agent's open questions. Names repeat across clients, so of several
   * matches the one in the ask's client wins, and with none there or
   * several there the answer is null: a wrong agent could hide a live ask.
   */
  static askingAgent(
    worker: string | undefined,
    agents: readonly AgentRecord[],
    client: string | null = null,
  ): AgentRecord | null {
    if (!worker) return null;
    const asker = address(worker);
    const named = agents.filter((a) =>
      [a.id, a.name, a.id.replace(/^session-/, "")].some(
        (n) => address(n) === asker,
      ),
    );
    if (named.length === 1) return named[0]!;
    const own = named.filter((a) => client !== null && a.customer === client);
    return own.length === 1 ? own[0]! : null;
  }

  /**
   * Why an Atlas question is over, or null while it may still wait. Its
   * session ended when the asking agent went offline after it asked, and
   * restarted when the agent's live session started after it asked. Any
   * other ask, and a question with no time or no known session, is never
   * called over.
   */
  static over(row: BeamRow, agents: readonly AgentRecord[]): OverReason | null {
    const { item } = row;
    if (item.kind !== "atlas") return null;
    const asked = Date.parse(item.since ?? "");
    const asking = BeamSignals.askingAgent(item.worker, agents, row.client);
    const session = asking?.session;
    if (Number.isNaN(asked) || !session) return null;
    if (session.state === "offline")
      return Date.parse(session.since) > asked ? "session-ended" : null;
    const started = Date.parse(session.activity?.startedAt ?? "");
    return started > asked ? "session-restarted" : null;
  }

  /** The asks not provably over; the rows as given while the agents are unknown. */
  static open(
    rows: readonly BeamRow[] | null,
    agents: readonly AgentRecord[] | null,
  ): BeamRow[] | null {
    if (!rows) return null;
    if (!agents) return [...rows];
    return rows.filter((row) => BeamSignals.over(row, agents) === null);
  }
}
