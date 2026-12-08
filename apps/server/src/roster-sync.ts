/**
 * One pass of Commander's roster over Atlas's agents: the roster agents
 * Atlas lacks are added, the rest get the roster's mapping, and agents
 * docked under this machine's raw host name get the roster's name for it.
 */
import { hostname as osHostname } from "node:os";

import { eq } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import { hostName, type Roster, type RosterMachines } from "./roster-file";
import { wantedAgents, type WantedAgent } from "./roster-wanted";
import * as schema from "./schema";

/** What one pass over the roster changed. */
export interface RosterSyncResult {
  added: string[];
  updated: string[];
  /** Roster agents left out: their client is not in Atlas. */
  skipped: string[];
  /** Docked agents renamed from the raw host name to the roster's. */
  rehosted: number;
}

type Transaction = Parameters<Parameters<AtlasDatabase["transaction"]>[0]>[0];
type AgentRow = typeof schema.agents.$inferSelect;

/** Adds one wanted agent, or sets its mapping when it differs; records which. */
function applyWanted(
  transaction: Transaction,
  want: WantedAgent,
  current: AgentRow | undefined,
  machines: RosterMachines,
  result: RosterSyncResult,
): void {
  if (!want.group || !want.id) {
    result.skipped.push(want.name);
    return;
  }
  const fields = {
    classification: want.group.classification,
    boundary: want.group.boundary,
    groupId: want.group.id,
    name: want.name,
    accountId: want.account,
    host: hostName(machines, want.machine),
    reach: want.reach,
  };
  if (!current) {
    transaction
      .insert(schema.agents)
      .values({
        id: want.id,
        ...fields,
        // The roster's note starts a new agent; after that the session
        // reader keeps the note, so the two never overwrite each other.
        note: want.note,
        status: "idle",
        workingOn: [],
      })
      .run();
    result.added.push(want.id);
    return;
  }
  const differs = (Object.keys(fields) as Array<keyof typeof fields>).some(
    (key) => current[key] !== fields[key],
  );
  if (!differs) return;
  transaction
    .update(schema.agents)
    .set(fields)
    .where(eq(schema.agents.id, want.id))
    .run();
  result.updated.push(want.id);
}

/**
 * One pass over the roster: the agents Atlas lacks are added, the rest set
 * to the roster's mapping. Returns what changed.
 */
export function syncRoster(
  database: AtlasDatabase,
  roster: Roster,
  machines: RosterMachines = {},
  rawHost: string = osHostname(),
): RosterSyncResult {
  const existing = new Map(
    database
      .select()
      .from(schema.agents)
      .all()
      .map((a) => [a.id, a]),
  );
  const wanted = wantedAgents(database, roster, machines);
  const result: RosterSyncResult = {
    added: [],
    updated: [],
    skipped: [],
    rehosted: 0,
  };
  const thisHost = hostName(machines, roster.machine);
  database.transaction((transaction) => {
    for (const want of wanted)
      applyWanted(transaction, want, existing.get(want.id), machines, result);
    // Agents docked for this machine's sessions carry the raw host name.
    if (rawHost && rawHost !== thisHost) {
      for (const agent of existing.values()) {
        if (agent.host !== rawHost) continue;
        transaction
          .update(schema.agents)
          .set({ host: thisHost })
          .where(eq(schema.agents.id, agent.id))
          .run();
        result.rehosted++;
      }
    }
  });
  return result;
}
