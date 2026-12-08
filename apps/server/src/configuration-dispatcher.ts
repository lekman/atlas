import { readFileSync } from "node:fs";

import {
  type DispatcherFileSettings,
  parseDispatcherFile,
} from "./configuration-dispatcher-file";
import {
  type EndpointConfiguration,
  readEndpoint,
} from "./configuration-endpoint";
import {
  defaultDispatcherSettings,
  type DispatcherSettings,
} from "./dispatcher-rules";

/** The dispatcher's settings, its name, and where it adds tasks and wakes agents. */
export interface DispatcherConfiguration {
  /** The rules' modes and the merge methods, from `ATLAS_DISPATCHER_FILE`, or the defaults. */
  settings: DispatcherSettings;
  /** The name task database changes are recorded under. */
  by: string;
  /**
   * The tasks MCP server's HTTP endpoint, for adding delegated tasks:
   * `ATLAS_TASKS_API_URL` and `ATLAS_TASKS_API_TOKEN_COMMAND`. Without it a
   * delegation is recorded as dry.
   */
  tasksApi?: EndpointConfiguration;
  /**
   * The Commander bridge, for waking an agent on a delegated task:
   * `ATLAS_COMMANDER_URL` and `ATLAS_COMMANDER_TOKEN_COMMAND`. Without it
   * the task is added and no agent is woken.
   */
  commander?: EndpointConfiguration;
  /** The GitHub command line merges run, `gh` unless `ATLAS_GITHUB_COMMAND` is set. */
  githubCommand: string;
  /**
   * Sweep each alert already open in `registry.json` once, so alerts that
   * were open before gh-events read their repository are triaged too.
   * On unless the dispatcher file sets `sweepOpenAlerts` to false.
   */
  sweepOpenAlerts: boolean;
}

/**
 * Reads the dispatcher's settings, or `undefined` when `ATLAS_DISPATCHER`
 * is `off`. The dispatcher file is read from disk here when it is set.
 */
export function readDispatcher(
  environment: Record<string, string | undefined>,
): DispatcherConfiguration | undefined {
  if (environment.ATLAS_DISPATCHER === "off") return undefined;
  const path = environment.ATLAS_DISPATCHER_FILE?.trim();
  const file: DispatcherFileSettings = path
    ? parseDispatcherFile(readFileSync(path, "utf8"))
    : { settings: defaultDispatcherSettings };
  const tasksApi = readEndpoint(
    environment,
    "ATLAS_TASKS_API_URL",
    "ATLAS_TASKS_API_TOKEN_COMMAND",
  );
  const commander = readEndpoint(
    environment,
    "ATLAS_COMMANDER_URL",
    "ATLAS_COMMANDER_TOKEN_COMMAND",
  );
  return {
    settings: file.settings,
    by: file.by ?? "atlas-dispatcher",
    ...(tasksApi ? { tasksApi } : {}),
    ...(commander ? { commander } : {}),
    githubCommand: environment.ATLAS_GITHUB_COMMAND?.trim() || "gh",
    sweepOpenAlerts: file.sweepOpenAlerts ?? true,
  };
}
