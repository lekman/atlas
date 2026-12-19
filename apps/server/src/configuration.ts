/**
 * Server settings, read from the environment. Every setting has a default
 * that is safe on the Mac mini: the server listens on the loopback address
 * only, and Tailscale Serve is what puts it on the tailnet.
 */
import { homedir } from "node:os";
import { join } from "node:path";

import {
  readSeed,
  readTasks,
  type Seed,
  type TaskDatabaseConfiguration,
} from "./configuration-data";
import {
  type DispatcherConfiguration,
  readDispatcher,
} from "./configuration-dispatcher";
import {
  type EndpointConfiguration,
  readEndpoint,
} from "./configuration-endpoint";
import {
  type MachineConfiguration,
  readMachineConfiguration,
} from "./configuration-machine";
import {
  type PullRequestConfiguration,
  PullRequestConfigurations,
} from "./configuration-pull-requests";
import {
  readSessions,
  type SessionsConfiguration,
} from "./configuration-sessions";

export {
  type AccountsConfiguration,
  parseAccountsFile,
} from "./configuration-accounts";
export type { Seed, TaskDatabaseConfiguration } from "./configuration-data";

import { LocalAddress, type LocalAddressSettings } from "./local-address";

export type { DispatcherConfiguration } from "./configuration-dispatcher";
export { parseDispatcherFile } from "./configuration-dispatcher-file";
export type { EndpointConfiguration } from "./configuration-endpoint";
export type { MachineConfiguration } from "./configuration-machine";
export type { SessionsConfiguration } from "./configuration-sessions";

/** Every server setting, as `readConfiguration` reads them from the environment. */
export interface Configuration
  extends MachineConfiguration,
    PullRequestConfiguration {
  /** Where the SQLite file lives. */
  databasePath: string;
  hostname: string;
  port: number;
  /**
   * What to write into an empty database: the invented dataset, a dataset
   * from a JSON file kept outside the repository, or nothing.
   */
  seed: Seed;
  /** Refuse callers without a machine token or a Tailscale Serve identity. */
  requireTokens: boolean;
  /**
   * Sign in to other services from this server, with the credentials in
   * this machine's Keychain. Set by `ATLAS_CONNECTORS=true`.
   */
  connectors: boolean;
  /** Where tasks come from, or `undefined` to serve SQLite alone. */
  tasks?: TaskDatabaseConfiguration;
  /**
   * Show invented development tracking (issue, branch, pull request) on
   * items tracked on GitHub, until the real integration exists. Set by
   * `ATLAS_FAKE_DEVELOPMENT=true`; the stored records never change.
   */
  fakeDevelopment: boolean;
  /**
   * The folder where gh-events writes `registry.json` and `events.jsonl`,
   * or `undefined` to leave GitHub state off. Set by
   * `ATLAS_GITHUB_STATE_DIR`; see `github-reader.ts`.
   */
  githubStateDirectory?: string;
  /**
   * Where live agent status comes from, or `undefined` to leave it off.
   * Set by `ATLAS_SESSIONS_DIR`; see `session-source.ts`.
   */
  sessions?: SessionsConfiguration;
  /**
   * The dispatcher: its rules on GitHub signals run whenever GitHub state
   * is on, and its rule on idle agents whenever live agent status is on,
   * unless `ATLAS_DISPATCHER=off`; see `dispatcher.ts` and
   * `idle-with-work.ts`.
   */
  dispatcher?: DispatcherConfiguration;
  /**
   * The tasks MCP server's HTTP endpoint, for sending each answer to an
   * agent's question back to the asking session: `ATLAS_TASKS_API_URL` and
   * `ATLAS_TASKS_API_TOKEN_COMMAND`, the same pair the dispatcher uses.
   * Without it answers are kept and not sent.
   */
  messages?: EndpointConfiguration;
  /** The status file the backup job writes: `ATLAS_BACKUP_STATUS_FILE`; see `backup-health.ts`. */
  backupStatusFile?: string;
  /** The address for a machine outside the tailnet: `ATLAS_LOCAL_ADDRESS`; see `local-address.ts`. */
  localAddress?: LocalAddressSettings;
}

/** Reads every server setting from the environment, `process.env` unless given. */
export function readConfiguration(
  environment: Record<string, string | undefined> = process.env,
): Configuration {
  const port = Number(environment.ATLAS_PORT ?? 7400);
  if (!Number.isInteger(port) || port < 1 || port > 65_535)
    throw new Error("ATLAS_PORT must be a port number");
  const sessions = readSessions(environment);
  const githubStateDirectory = environment.ATLAS_GITHUB_STATE_DIR?.trim();
  const backupStatusFile = environment.ATLAS_BACKUP_STATUS_FILE?.trim();
  const localAddress = LocalAddress.read(environment);
  const dispatcher =
    githubStateDirectory || sessions ? readDispatcher(environment) : undefined;
  const messages = readEndpoint(
    environment,
    "ATLAS_TASKS_API_URL",
    "ATLAS_TASKS_API_TOKEN_COMMAND",
  );
  return {
    databasePath:
      environment.ATLAS_DATABASE ??
      join(homedir(), "Library", "Application Support", "Atlas", "atlas.db"),
    hostname: environment.ATLAS_HOSTNAME ?? "127.0.0.1",
    port,
    seed: readSeed(environment.ATLAS_SEED),
    requireTokens: environment.ATLAS_REQUIRE_TOKENS === "true",
    connectors: environment.ATLAS_CONNECTORS === "true",
    tasks: readTasks(environment),
    fakeDevelopment: environment.ATLAS_FAKE_DEVELOPMENT === "true",
    ...(githubStateDirectory ? { githubStateDirectory } : {}),
    ...(sessions ? { sessions } : {}),
    ...(dispatcher ? { dispatcher } : {}),
    ...(messages ? { messages } : {}),
    ...(backupStatusFile ? { backupStatusFile } : {}),
    ...(localAddress && { localAddress }),
    ...readMachineConfiguration(environment),
    ...PullRequestConfigurations.read(environment),
  };
}
