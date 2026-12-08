/**
 * Where Atlas's data comes from: the seed for an empty database, and the
 * task database the server reads when `ATLAS_TASKS_HOST` is set.
 */

/** What to write into an empty database: nothing, the invented dataset, or a JSON file. */
export type Seed =
  { kind: "none" } | { kind: "fixtures" } | { kind: "file"; path: string };

/**
 * The task database. Set `ATLAS_TASKS_HOST` to turn it on. The password
 * is never set directly: `ATLAS_TASKS_PASSWORD_COMMAND` names a command
 * that prints it, such as a Keychain lookup.
 */
export interface TaskDatabaseConfiguration {
  hostname: string;
  port: number;
  database: string;
  username: string;
  /** A command that prints the password. Absent when the database needs none. */
  passwordCommand?: string;
  /** Seconds between reads. */
  pollSeconds: number;
  /** Only these clients, when set: `ATLAS_TASKS_CLIENTS`, ids joined by commas. */
  clients?: string[];
}

/** Reads `ATLAS_SEED`: unset, `fixtures`, or the path of a `.json` file. */
export function readSeed(value: string | undefined): Seed {
  if (!value) return { kind: "none" };
  if (value === "fixtures") return { kind: "fixtures" };
  if (value.endsWith(".json")) return { kind: "file", path: value };
  throw new Error("ATLAS_SEED must be fixtures or the path of a .json file");
}

/** Reads the task database settings, or `undefined` when `ATLAS_TASKS_HOST` is not set. */
export function readTasks(
  environment: Record<string, string | undefined>,
): TaskDatabaseConfiguration | undefined {
  const hostname = environment.ATLAS_TASKS_HOST;
  if (!hostname) return undefined;
  const database = environment.ATLAS_TASKS_DATABASE;
  const username = environment.ATLAS_TASKS_USER;
  if (!database || !username)
    throw new Error(
      "ATLAS_TASKS_HOST needs ATLAS_TASKS_DATABASE and ATLAS_TASKS_USER",
    );
  const port = Number(environment.ATLAS_TASKS_PORT ?? 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65_535)
    throw new Error("ATLAS_TASKS_PORT must be a port number");
  const pollSeconds = Number(environment.ATLAS_TASKS_POLL_SECONDS ?? 30);
  if (!Number.isFinite(pollSeconds) || pollSeconds < 1)
    throw new Error("ATLAS_TASKS_POLL_SECONDS must be 1 or more");
  const passwordCommand = environment.ATLAS_TASKS_PASSWORD_COMMAND?.trim();
  const clients = (environment.ATLAS_TASKS_CLIENTS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  for (const id of clients)
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id))
      throw new Error(
        "ATLAS_TASKS_CLIENTS must be client ids joined by commas",
      );
  return {
    hostname,
    port,
    database,
    username,
    ...(passwordCommand ? { passwordCommand } : {}),
    pollSeconds,
    ...(clients.length ? { clients } : {}),
  };
}
