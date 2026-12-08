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

/**
 * The machines file, or none when no path is set or the file is not an
 * object. A file that cannot be read or is not JSON is logged and read as
 * none, so the server still starts and hosts show the machines' own names.
 */
export function readMachines(path: string | undefined): RosterMachines {
  if (!path) return {};
  try {
    const value = JSON.parse(readFileSync(path, "utf8")) as unknown;
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as RosterMachines)
      : {};
  } catch (error) {
    console.warn(
      `roster: the machines file ${path} could not be read; hosts show the machines' own names`,
      error,
    );
    return {};
  }
}

/** The seed's id for a name: lower case, runs of other characters as one "-". */
export const rosterId = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * The roster file, or null when it is not a roster. Throws when the file
 * cannot be read, and when it is not JSON, with the parse error as `cause`.
 */
export function readRoster(path: string): Roster | null {
  const text = readFileSync(path, "utf8");
  let value: Partial<Roster>;
  try {
    value = JSON.parse(text) as Partial<Roster>;
  } catch (error) {
    throw new Error("the roster is not valid JSON", { cause: error });
  }
  if (
    !value ||
    typeof value.commander !== "string" ||
    typeof value.machine !== "string" ||
    !Array.isArray(value.agents)
  )
    return null;
  return {
    commander: value.commander,
    machine: value.machine,
    agents: value.agents.filter(hasNameAndClient).map(rosterAgent),
  };
}

const hasNameAndClient = (a: Partial<RosterAgent> | null): a is RosterAgent =>
  !!a && typeof a.name === "string" && typeof a.client === "string";

/** An agent with only the strings of its owns list, and its note when it is one. */
function rosterAgent(agent: RosterAgent): RosterAgent {
  // The file is not checked beyond name and client, so these may be anything.
  const { owns, note, ...rest } = agent as Omit<
    RosterAgent,
    "owns" | "note"
  > & {
    owns?: unknown;
    note?: unknown;
  };
  return {
    ...rest,
    ...(Array.isArray(owns)
      ? { owns: owns.filter((o): o is string => typeof o === "string") }
      : {}),
    ...(typeof note === "string" ? { note } : {}),
  };
}
