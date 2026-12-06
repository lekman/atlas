import { agentState, type AgentRecord } from "./agent-state";
import type { HerdrTerminal } from "./herdr-terminal";

const normal = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

/** "Mac mini" and "mac-mini" are the same machine. */
const sameMachine = (host: string, machine: string | null) =>
  !!machine &&
  normal(host).replace(/[^a-z0-9]/g, "") ===
    machine.replace(/[^a-z0-9]/gi, "").toLowerCase();

/** The group a terminal shows under when no Atlas agent has its name. */
export const HERDR_SYSTEM = "Herdr";

/**
 * Every Atlas agent with the Herdr terminals that run it, and one more agent
 * for each Herdr space no Atlas agent is named after.
 *
 * A Herdr space is named after its session, so a terminal joins the Atlas
 * agent of the same name, ignoring case and spacing. A space can hold more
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
    const name = t.space ?? t.folder ?? t.address;
    const key = normal(name);
    spaces.set(key, [...(spaces.get(key) ?? []), t]);
  }
  const joined = new Map<string, HerdrTerminal[]>();
  const extra: AgentRecord[] = [];
  for (const [key, list] of spaces) {
    const named = agents.filter((a) => normal(a.name) === key);
    if (!named.length) {
      const first = list[0]!;
      extra.push({
        // The space's name, so the row keeps its id when one of its terminals closes.
        id: `herdr:${key}`,
        name: first.space ?? first.folder ?? first.address,
        clientId: null,
        customer: HERDR_SYSTEM,
        host: first.machine ?? "",
        status: "idle",
        note: "",
        herdr: list,
      });
      continue;
    }
    // Each terminal picks its own agent, so terminals of one space on two
    // machines can join two agents of that name.
    for (const t of list) {
      const pick =
        named.find((a) => sameMachine(a.host, t.machine)) ??
        named.find((a) => agentState(a) !== "offline") ??
        named[0]!;
      joined.set(pick.id, [...(joined.get(pick.id) ?? []), t]);
    }
  }
  return [
    ...agents.map((a) => {
      const list = joined.get(a.id);
      return list ? { ...a, herdr: list } : a;
    }),
    ...extra,
  ];
}

/**
 * Whether an agent speaks for its group: it carries the group's own name,
 * by key or as the page names the group, like Halcyon Labs in Halcyon Labs.
 */
export function isOrchestrator(agent: AgentRecord, groupName: string): boolean {
  const name = normal(agent.name);
  return name === normal(agent.customer) || name === normal(groupName);
}
