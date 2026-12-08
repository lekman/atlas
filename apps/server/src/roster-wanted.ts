/**
 * What Commander's roster wants in Atlas: the commander and each roster
 * agent, with the group of its client, the account and the reach of its
 * machine, and the note a new agent starts with.
 */
import type { AtlasDatabase } from "./database";
import {
  rosterId,
  type Reach,
  type Roster,
  type RosterMachines,
} from "./roster-file";
import * as schema from "./schema";

/** One agent as the roster wants it in Atlas. */
export interface WantedAgent {
  id: string;
  name: string;
  group: typeof schema.agentGroups.$inferSelect | undefined;
  machine: string | undefined;
  note: string;
  account: string;
  reach: Reach;
}

const shorten = (text: string, length: number) =>
  text.length <= length ? text : `${text.slice(0, length - 1)}…`;

/** The commander and every roster agent, each with its group, account and reach. */
export function wantedAgents(
  database: AtlasDatabase,
  roster: Roster,
  machines: RosterMachines,
): WantedAgent[] {
  const clients = database.select().from(schema.clients).all();
  const groups = database.select().from(schema.agentGroups).all();
  const accounts = new Set(
    database
      .select()
      .from(schema.accounts)
      .all()
      .map((a) => a.id),
  );
  const home = clients.find((c) => c.home === true);
  const firstAccount = [...accounts][0] ?? "";
  const accountFor = (machine: string | undefined) => {
    const wanted = machine ? machines[machine]?.account : undefined;
    return wanted && accounts.has(wanted) ? wanted : firstAccount;
  };
  const reachFor = (machine: string | undefined): Reach =>
    (machine ? machines[machine]?.reach : undefined) ?? "none";
  const groupOf = (clientName: string) => {
    const client =
      clients.find((c) => c.name.toLowerCase() === clientName.toLowerCase()) ??
      null;
    return client ? groups.find((g) => g.clientId === client.id) : undefined;
  };

  return [
    {
      id: rosterId(roster.commander),
      name: roster.commander,
      group: home ? groups.find((g) => g.clientId === home.id) : undefined,
      machine: roster.machine,
      note: "Plans the day and hands work to the other sessions",
      account: accountFor(roster.machine),
      reach: reachFor(roster.machine),
    },
    ...roster.agents.map((agent) => ({
      id: rosterId(agent.name),
      name: agent.name,
      group: groupOf(agent.client),
      machine: agent.machine,
      note: shorten((agent.owns ?? []).join("; ") || agent.note || "", 200),
      account: accountFor(agent.machine),
      reach: reachFor(agent.machine),
    })),
  ];
}
