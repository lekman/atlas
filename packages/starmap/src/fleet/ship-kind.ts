import type { Account, Agent } from "@atlas/core";

/**
 * The kind of worker a ship is, which picks its hull: a script, an AI
 * agent, or the commander that plans the day for the others.
 */
export type ShipKind = "script" | "agent" | "commander";

/**
 * An agent as the kind needs it. `commander` marks the commander; the data
 * model does not carry it yet, so today it is set only where a caller adds it.
 */
export type KindedAgent = Pick<Agent, "accountId"> & { commander?: boolean };

/** Runtimes that run fixed steps, with no model deciding what to do. */
const SCRIPTED: readonly Account["runtime"][] = ["script", "n8n"];

/**
 * Works out a ship's kind from its agent. A script or an n8n workflow is a
 * script, because both run fixed steps; every Claude or Gemini session is
 * an agent, and the agent marked as commander is the commander.
 */
export class ShipKinds {
  /** The kind of `agent`, given the accounts it may run under. */
  static of(
    agent: KindedAgent,
    accounts: readonly Pick<Account, "id" | "runtime">[],
  ): ShipKind {
    if (agent.commander) return "commander";
    const runtime = accounts.find((a) => a.id === agent.accountId)?.runtime;
    return runtime && SCRIPTED.includes(runtime) ? "script" : "agent";
  }
}
