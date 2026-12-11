import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type Clock,
  type Configuration,
  type Log,
  type TaskDatabase,
  TaskTools,
  type WorklistSource,
} from "@atlas/dashboard-host";
import { HostConfiguration } from "../configuration/host-configuration";
import { BunSyncProcesses } from "../sync/sync-processes";
import { DiskDashboardFiles } from "./disk-dashboard-files";
import { DiskVaultFiles } from "./disk-vault-files";
import { HttpTaskDatabase } from "./http-task-database";

/** The settings the worklist tools run with; the stdio entry reads them from the environment, a server gives its own. */
export interface TaskToolSettings {
  /** DASHBOARD_HOME as given: the configuration folder. Empty or left out means `codeFolder`. */
  configurationFolder?: string;
  /** DASHBOARD_VAULT as given: the vault. Empty or left out means the configuration folder's parent. */
  vault?: string;
  /** apps/dashboard-host: where sync_events.py is, and the default configuration folder. */
  codeFolder: string;
  /** The home folder: `~` in the two folders, ~/.claude/dashboard-snapshots and ~/.local/bin/mise. */
  home: string;
  /** PATH, where mise is looked for first. */
  searchPath: string;
  /** The working folder a relative PATH entry is taken from. */
  workingFolder: string;
  /** The bun that runs the Jira script, such as process.execPath. */
  bun: string;
  /** The Jira script: apps/dashboard-host/src/jira/main.ts. */
  jiraScript: string;
  /** The environment the sync scripts get; the process's own when left out. */
  environment?: Record<string, string | undefined>;
}

/** What the factory builds: the tools, and the parts other tools share. */
export interface TaskToolParts {
  tools: TaskTools;
  worklist: WorklistSource;
  database: TaskDatabase;
  configuration: Configuration;
}

/** Builds the worklist tools on this machine's disk, Keychain and task database. */
export class TaskToolsAdapter {
  /** The tools from the settings, with the clock and the log the host shares. */
  static create(
    settings: TaskToolSettings,
    shared: { clock: Clock; log: Log },
  ): TaskToolParts {
    const configuration = HostConfiguration.fromSettings(settings);
    const database = new HttpTaskDatabase(configuration.file("tasks.json"));
    const files = new DiskVaultFiles(configuration.vault);
    const tools = new TaskTools({
      configuration,
      database,
      vault: files,
      dashboardFiles: new DiskDashboardFiles(),
      processes: new BunSyncProcesses(settings.environment),
      mise: {
        which: (name) =>
          Bun.which(name, {
            PATH: settings.searchPath,
            cwd: settings.workingFolder,
          }),
        exists: (path) => existsSync(path),
        home: settings.home,
        workingFolder: () => settings.workingFolder,
      },
      scripts: {
        events: join(settings.codeFolder, "sync_events.py"),
        jira: [settings.bun, settings.jiraScript],
      },
      snapshots: join(settings.home, ".claude", "dashboard-snapshots"),
      clock: shared.clock,
      log: shared.log,
    });
    return { tools, worklist: tools.worklist, database, configuration };
  }
}
