import type { Account, Agent } from "@atlas/core";

/**
 * The kind of worker a ship is, which picks its hull: a script, an AI
 * agent, or the commander that plans the day for the others.
 */
export type ShipKind = "script" | "agent" | "commander";

/** Runtimes that run fixed steps, with no model deciding what to do. */
const SCRIPTED: readonly Account["runtime"][] = ["script", "n8n"];

/**
 * Works out a ship's kind from its agent. An agent the settings list as a
 * carrier is the commander; a script or an n8n workflow is a script,
 * because both run fixed steps; every Claude or Gemini session is an agent.
 */
export class ShipKinds {
  /** The kind of `agent`, given the accounts it may run under and the agent ids drawn as the carrier. */
  static of(
    agent: Pick<Agent, "id" | "accountId">,
    accounts: readonly Pick<Account, "id" | "runtime">[],
    carriers: readonly string[] = [],
  ): ShipKind {
    if (carriers.includes(agent.id)) return "commander";
    const runtime = accounts.find((a) => a.id === agent.accountId)?.runtime;
    return runtime && SCRIPTED.includes(runtime) ? "script" : "agent";
  }
}
