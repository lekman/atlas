/**
 * Docked agents: a live session that matches no agent becomes an agent in
 * the home client's first group, and is removed again later.
 */
import type { Dataset } from "@atlas/core";
import { eq } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import * as schema from "./schema";
import type { Session } from "./session-file";
import { stateOf, statusFor } from "./session-match";

/** The note a docked agent starts with. */
export const dockedNote = "Not in the roster";

/** A session name as a lower-case identifier, for a docked agent's id. */
export function sessionSlug(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((part) => part !== "")
    .join("-");
}

/** An id for a docked agent that no record in `taken` uses: `session-<slug>`, then -2, -3. */
export function dockedAgentId(
  name: string,
  taken: ReadonlySet<string>,
): string {
  const slug = sessionSlug(name);
  const base = slug ? `session-${slug}` : "session";
  if (!taken.has(base)) return base;
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}-${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Removes a docked agent, and any vessel launched from it. */
export function forgetDocked(database: AtlasDatabase, agentId: string): void {
  database.transaction((transaction) => {
    transaction
      .delete(schema.agents)
      .where(eq(schema.agents.parentId, agentId))
      .run();
    transaction
      .delete(schema.agents)
      .where(eq(schema.agents.id, agentId))
      .run();
  });
}

/** Every record id in a dataset, so a docked agent's id is new. */
function takenIds(dataset: Dataset): Set<string> {
  return new Set<string>(
    [
      ...dataset.clients,
      ...dataset.accounts,
      ...dataset.groups,
      ...dataset.agents,
      ...dataset.requirements,
      ...dataset.workstreams,
      ...dataset.items,
      ...dataset.questions,
      ...dataset.decisions,
    ].map((record) => record.id),
  );
}

/**
 * Adds a docked agent for an unknown session, in the home client's first
 * group, on `host`. False when there is no home group or account.
 */
export function dockSession(
  database: AtlasDatabase,
  host: string,
  dataset: Dataset,
  session: Session,
  name: string,
): boolean {
  const home = dataset.clients.find((client) => client.home === true);
  const group = dataset.groups.find((each) => each.clientId === home?.id);
  const account = dataset.accounts[0];
  if (!group || !account) return false;
  const id = dockedAgentId(name, takenIds(dataset));
  database.transaction((transaction) => {
    transaction
      .insert(schema.agents)
      .values({
        id,
        classification: group.classification,
        boundary: group.boundary,
        groupId: group.id,
        name,
        accountId: account.id,
        host,
        reach: "local",
        status: statusFor[stateOf(session)].to,
        workingOn: [],
        note: dockedNote,
      })
      .run();
    transaction
      .insert(schema.sessionAgents)
      .values({
        agentId: id,
        docked: true,
        sessionName: name.toLowerCase(),
        // Claude Code's own status, so a session docked while limited enters
        // `limited` at its first apply and reports its usage limit there.
        lastState: session.status,
        offlineSince: null,
      })
      .run();
  });
  return true;
}
