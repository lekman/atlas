// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * Keeps Atlas's agents in step with Commander's roster
 * (`~/.claude/commander.json`). The seed copies the roster once, into an
 * empty database; workers added to the roster later were never known, and
 * their sessions docked as "Not in the roster" under the home client.
 *
 * Each read adds the roster agents Atlas lacks, with the roster's note, and
 * sets, for every roster agent, its client's group, governance, account,
 * host and reach, in
 * the machines file's mapping. It never changes an agent's status or work, and
 * never removes an agent: a name gone from the roster stays until removed
 * by hand. Agents docked for sessions on this machine get the roster's name
 * for it ("Mac mini") instead of the raw host name, so one machine is one
 * host. A docked agent whose name now names a roster agent is forgotten by
 * the session reader on its next read.
 */
import { statSync } from "node:fs";

import type { AtlasDatabase } from "./database";
import { hostName, readRoster, type RosterMachines } from "./roster-file";
import { syncRoster } from "./roster-sync";

export {
  hostName,
  readMachines,
  readRoster,
  rosterId,
  type Roster,
  type RosterAgent,
  type RosterMachines,
} from "./roster-file";
export { syncRoster, type RosterSyncResult } from "./roster-sync";

/** Commander's roster, read on a timer and kept in step with Atlas's agents. */
export interface RosterSource {
  /** Reads the roster when it changed and applies it. Never throws. */
  poll(): void;
  start(): void;
  stop(): void;
  /** Called after a read that changed agents, so open pages reload. */
  subscribe(listener: () => void): () => void;
  health(): {
    ok: boolean;
    path: string;
    agents: number;
    lastSync: string | null;
    error: string | null;
  };
  /** The roster's name for this machine, such as "Mac mini", or undefined before a read. */
  hostName(): string | undefined;
}

/** A roster source for the file at `path`; call `start` to poll it. */
export function createRosterSource({
  path,
  machines = {},
  database,
  pollSeconds = 60,
  log = console.log,
  now = () => new Date(),
}: {
  path: string;
  /** What each roster machine means in Atlas; see `RosterMachines`. */
  machines?: RosterMachines;
  database: AtlasDatabase;
  pollSeconds?: number;
  log?: (...parts: unknown[]) => void;
  now?: () => Date;
}): RosterSource {
  const listeners = new Set<() => void>();
  let seen: number | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let state = {
    ok: false,
    agents: 0,
    lastSync: null as string | null,
    error: "the roster has not been read yet" as string | null,
  };
  let machine: string | undefined;

  function poll() {
    try {
      const mtime = statSync(path).mtimeMs;
      if (seen === mtime) return;
      const roster = readRoster(path);
      if (!roster) {
        state = {
          ...state,
          ok: false,
          error: "the roster has no commander, machine or agents list",
        };
        return;
      }
      seen = mtime;
      machine = roster.machine;
      const result = syncRoster(database, roster, machines);
      state = {
        ok: true,
        agents: roster.agents.length + 1,
        lastSync: now().toISOString(),
        error: null,
      };
      const changed =
        result.added.length + result.updated.length + result.rehosted > 0;
      if (changed) {
        log(
          `roster: added ${result.added.join(", ") || "none"}; updated ${result.updated.join(", ") || "none"}; rehosted ${result.rehosted}`,
        );
        for (const listener of listeners) listener();
      }
      if (result.skipped.length)
        log(`roster: no client in Atlas for ${result.skipped.join(", ")}`);
      if (result.duplicates.length)
        log(
          `roster: left out ${result.duplicates.join(", ")}, as an earlier agent has the same id`,
        );
    } catch (error) {
      const message = `the roster could not be read: ${String(error).slice(0, 120)}`;
      const known = state.error === message;
      state = { ...state, ok: false, error: message };
      // Once per new failure: poll runs every minute, and health keeps it.
      if (!known) log(`roster: ${path} could not be read`, error);
    }
  }

  return {
    poll,
    start() {
      timer ??= setInterval(poll, pollSeconds * 1000);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = undefined;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    health: () => ({ ...state, path }),
    hostName: () => (machine ? hostName(machines, machine) : undefined),
  };
}
