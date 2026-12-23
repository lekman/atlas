// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { AgentRecord } from "@atlas/ui/console";

/** A name in the form a session address takes: lower-case words joined by hyphens. */
const address = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

/**
 * Which agent asked a question, for the links from an ask to its agent.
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
}
