// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
import { HerdrJoin } from "@atlas/core";

import { type AgentRecord, agentState } from "./agent-state";
import type { HerdrTerminal } from "./herdr-terminal";

const normal = (text: string) => HerdrJoin.normal(text);

/** The group a terminal shows under when no Atlas agent has its name and its space names no client. */
export const UNASSIGNED = "Unassigned";

/** A client as the join reads it: the page's key for it, and its name. */
export interface JoinClient {
  key: string;
  name: string;
}

/** The programs Herdr names in a terminal that is only a shell. */
const SHELLS = new Set(["sh", "bash", "zsh", "fish"]);

/** Whether a terminal runs an agent: Herdr recognised a program in it that is not a shell. */
const runsAgent = (terminal: HerdrTerminal) =>
  !!terminal.agent && !SHELLS.has(terminal.agent);

/**
 * What a space's row is called: the tab of its one terminal when the tab is
 * a name, so a session in a space named after its client keeps its own
 * name, and otherwise the space.
 */
function rowName(terminals: readonly HerdrTerminal[]): string {
  const [first, second] = terminals;
  if (!first) return "";
  const tab = first.tab?.trim() ?? "";
  return !second && tab && !/^\d+$/.test(tab)
    ? tab
    : HerdrJoin.spaceName(first);
}

/**
 * Every Atlas agent with the Herdr terminals that run it, and one more agent
 * for each Herdr space no Atlas agent is named after. That agent sits under
 * the client its space is named after, by key or by name, and otherwise
 * under Unassigned. Herdr says which sessions exist. Only an agent's own
 * record in Atlas, or its space's name, says which client it works for.
 *
 * A Herdr space is named after its session, so a terminal joins the Atlas
 * agent of the same name, ignoring case and spacing. A space that holds
 * several sessions names each in a tab, so when no agent has the space's
 * name, a terminal joins the agent named after its tab, on any machine. A
 * space can hold more than one terminal, and each one stays apart by its
 * address. When two Atlas agents share the name, each terminal joins the
 * one on its machine, else the one that is not offline, else the first.
 * Shells are left out, whether Herdr names no program in them or names the
 * shell.
 */
export function withHerdr(
  agents: readonly AgentRecord[],
  terminals: readonly HerdrTerminal[],
  clients: readonly JoinClient[] = [],
): AgentRecord[] {
  const clientOf = (space: string) =>
    clients.find((c) => normal(c.key) === space || normal(c.name) === space);
  const spaces = new Map<string, HerdrTerminal[]>();
  for (const t of terminals) {
    if (!runsAgent(t)) continue;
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
      name: rowName(left),
      clientId: null,
      customer: clientOf(key)?.key ?? UNASSIGNED,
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
