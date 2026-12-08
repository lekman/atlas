/**
 * Commander's roster file (`~/.claude/commander.json`) and the machines
 * file beside it, as Atlas reads them, with the names and ids the roster
 * sync gives its agents.
 */
import { readFileSync } from "node:fs";

/** One worker in the roster, as Commander keeps it. */
export interface RosterAgent {
  name: string;
  client: string;
  machine?: string;
  owns?: string[];
  note?: string;
}

/** Commander's roster: the commander, its machine and its workers. */
export interface Roster {
  /** The commander's own name. */
  commander: string;
  /** The machine the commander runs on. */
  machine: string;
  agents: RosterAgent[];
}

/** How Commander reaches a machine's sessions. */
export type Reach = "ssh" | "local" | "none";

/**
 * What each roster machine means in Atlas: the host name views show, the
 * account its sessions run under, and how Commander reaches it. Kept on
 * the machine (`ATLAS_ROSTER_MACHINES`), not in the code, since it names
 * real machines.
 */
export type RosterMachines = Readonly<
  Record<string, { host?: string; account?: string; reach?: Reach }>
>;

/** A machine's host name for views: its mapped name, else the machine's own. */
export const hostName = (
  machines: RosterMachines,
  machine: string | undefined,
): string => (machine && machines[machine]?.host) || machine || "unknown";

/** The machines file, or none when it is missing or not an object. */
export function readMachines(path: string | undefined): RosterMachines {
  if (!path) return {};
  try {
    const value = JSON.parse(readFileSync(path, "utf8")) as unknown;
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as RosterMachines)
      : {};
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved as it was; the next commit logs the error
  } catch {
    return {};
  }
}

/** The seed's id for a name: lower case, runs of other characters as one "-". */
export const rosterId = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The roster file, or null when it is missing or not a roster. */
export function readRoster(path: string): Roster | null {
  try {
    const value = JSON.parse(readFileSync(path, "utf8")) as Partial<Roster>;
    if (
      typeof value.commander !== "string" ||
      typeof value.machine !== "string" ||
      !Array.isArray(value.agents)
    )
      return null;
    return {
      commander: value.commander,
      machine: value.machine,
      agents: value.agents.filter(
        (a): a is RosterAgent =>
          !!a && typeof a.name === "string" && typeof a.client === "string",
      ),
    };
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved as it was; the next commit keeps the error
  } catch {
    return null;
  }
}
