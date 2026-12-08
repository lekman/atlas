/**
 * The docking pass of a poll: docked agents that have gone are forgotten,
 * and unknown sessions with no docked agent yet are docked.
 */
import type { Agent, Dataset } from "@atlas/core";

import { dockSession, forgetDocked } from "./session-docked";
import { matchSession } from "./session-match";
import type {
  SessionConnection,
  SessionReaderContext,
} from "./session-reader-context";
import type { UnknownSession } from "./session-sort";
import { sessionRows, type SessionRow } from "./session-state";

/** The unknown sessions of one poll, by lower-case name. */
export type Unknown = ReadonlyMap<string, UnknownSession>;

/**
 * Forgets docked agents whose name now names a roster agent, or that have
 * been offline for the whole forget window. True when one went.
 */
export function forgetGone(
  context: SessionReaderContext,
  roster: readonly Agent[],
  stored: ReadonlyMap<string, SessionRow>,
  unknown: Unknown,
  at: Date,
): boolean {
  let changed = false;
  const forgetBefore = at.getTime() - context.forgetHours * 3_600_000;
  for (const row of stored.values()) {
    if (!row.docked) continue;
    const rosterNow = matchSession(roster, row.sessionName);
    const expired =
      !unknown.has(row.sessionName) &&
      row.offlineSince !== null &&
      Date.parse(row.offlineSince) <= forgetBefore;
    if (rosterNow.agentId || rosterNow.ambiguous || expired) {
      forgetDocked(context.database, row.agentId);
      changed = true;
    }
  }
  return changed;
}

/**
 * Docks every unknown session that has no docked agent yet. `first` is the
 * dataset read before any docked agent was forgotten, so a new id never reuses
 * a forgotten one.
 */
export function dockUnknown(
  context: SessionReaderContext,
  connection: SessionConnection,
  first: Dataset,
  unknown: Unknown,
): { changed: boolean; error: string | null } {
  const dockedByName = new Map(
    [...sessionRows(context.database).values()]
      .filter((row) => row.docked)
      .map((row) => [row.sessionName, row]),
  );
  let dataset = first;
  let changed = false;
  let error: string | null = null;
  for (const [key, { session, name }] of unknown) {
    if (dockedByName.has(key)) continue;
    if (dockSession(context.database, context.host, dataset, session, name)) {
      changed = true;
      dataset = connection.dataset();
    } else error = "no home group or account to dock unknown sessions in";
  }
  return { changed, error };
}
