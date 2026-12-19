// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
import { HerdrJoin } from "@atlas/core";

import { type AgentRecord, agentState } from "./agent-state";
import type { HerdrTerminal } from "./herdr-terminal";

const normal = (text: string) => HerdrJoin.normal(text);

/** The group a terminal shows under when no Atlas agent has its name. */
export const HERDR_SYSTEM = "Herdr";

/**
 * Every Atlas agent with the Herdr terminals that run it, and one more agent
 * for each Herdr space no Atlas agent is named after.
 *
 * A Herdr space is named after its session, so a terminal joins the Atlas
 * agent of the same name, ignoring case and spacing. A space that holds
 * several sessions names each in a tab, so when no agent has the space's
 * name, a terminal joins the agent on its machine named after its tab. A space can hold more
 * than one terminal, and each one stays apart by its address. When two Atlas
 * agents share the name, each terminal joins the one on its machine, else
 * the one that is not offline, else the first. Plain shells, which
 * Herdr recognises no agent in, are left out.
 */
export function withHerdr(
  agents: readonly AgentRecord[],
  terminals: readonly HerdrTerminal[],
): AgentRecord[] {
  const spaces = new Map<string, HerdrTerminal[]>();
  for (const t of terminals) {
    if (!t.agent) continue;
    const key = normal(HerdrJoin.spaceName(t));
    spaces.set(key, [...(spaces.get(key) ?? []), t]);
  }
  const joined = new Map<string, HerdrTerminal[]>();
  const extra: AgentRecord[] = [];
  const online = (a: AgentRecord) => agentState(a) !== "offline";
  for (const [key, list] of spaces) {
    // Each terminal picks its own agent, so terminals of one space on two
    // machines can join two agents of that name.
    const left = list.filter((t) => {
      const pick = HerdrJoin.agentFor(t, agents, online);
      if (pick) joined.set(pick.id, [...(joined.get(pick.id) ?? []), t]);
      return !pick;
    });
    const first = left[0];
    if (!first) continue;
    extra.push({
      // The space's name, so the row keeps its id when one of its terminals closes.
      id: `herdr:${key}`,
      name: HerdrJoin.spaceName(first),
      clientId: null,
      customer: HERDR_SYSTEM,
      host: first.machine ?? "",
      status: "idle",
      note: "",
      herdr: left,
    });
  }
  return [
    ...agents.map((a) => {
      const list = joined.get(a.id);
      return list ? { ...a, herdr: list } : a;
    }),
    ...extra,
  ];
}

/** An agent, and whether the console marked it as its client's orchestrator from the configuration. */
export type OrchestratorMark = AgentRecord & { orchestrator?: boolean };

/**
 * Whether an agent speaks for its group: the console marked it so from the
 * configuration, such as an Admin session, or, with no mark, it carries the
 * group's own name, by key or as the page names the group, like Halcyon
 * Labs in Halcyon Labs.
 */
export function isOrchestrator(
  agent: OrchestratorMark,
  groupName: string,
): boolean {
  if (agent.orchestrator !== undefined) return agent.orchestrator;
  const name = normal(agent.name);
  return name === normal(agent.customer) || name === normal(groupName);
}
