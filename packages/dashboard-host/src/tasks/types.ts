import type { Clock, Configuration, Log, TaskDatabase } from "../core/types";

/** The vault as the worklist reads it: Dashboard.md and the details pages. */
export interface VaultFiles {
  /** A file's text as strict UTF-8, a byte order mark kept, as Python's read_text(encoding="utf-8"). Rejects when it cannot be read. */
  readText(path: string): Promise<string>;
  /** A file's text with bad UTF-8 replaced, as read_text(errors="replace"). */
  readTextReplacing(path: string): Promise<string>;
  /** When a file last changed. Rejects when it is not there. */
  modifiedAt(path: string): Promise<Date>;
  /**
   * The real path (links followed) of a vault-relative path, when that is a
   * file inside the vault, with its modification time; otherwise null.
   */
  detailsFile(
    relative: string,
  ): Promise<{ path: string; modifiedAt: Date } | null>;
  /**
   * Every file below the vault as a vault-relative path with "/", in
   * os.walk's order: a folder's files, then its folders'. A folder whose
   * name `enters` refuses is not entered, and links to folders are not
   * followed.
   */
  files(enters: (folderName: string) => boolean): Promise<string[]>;
}

/** The files a Dashboard.md edit touches. */
export interface DashboardFiles {
  /** A file's text as strict UTF-8. */
  read(path: string): Promise<string>;
  /** Writes text as UTF-8, replacing the file. */
  write(path: string, text: string): Promise<void>;
  /** Renames a file over another, as os.replace. */
  replace(from: string, to: string): Promise<void>;
  /** The names in a folder; none when it is not there. */
  names(folder: string): Promise<string[]>;
  /** Makes a folder and its parents. */
  makeFolder(path: string): Promise<void>;
  /** Copies a file with its times and mode, as shutil.copy2. */
  copyKeepingTimes(from: string, to: string): Promise<void>;
  /** A file's modification time, in seconds since 1970. */
  modifiedSeconds(path: string): Promise<number>;
  /** Deletes a file. */
  remove(path: string): Promise<void>;
}

/** How one script run ended. */
export interface ScriptExit {
  /** It ran past its time and was killed. */
  timedOut: boolean;
  exitCode: number;
  /** Its standard error, as text. */
  stderr: string;
}

/** The processes and files the Refresh sync uses. */
export interface SyncProcesses {
  /** Makes a new temporary folder whose name starts with `prefix`. */
  makeTemporaryFolder(prefix: string): Promise<string>;
  /** Removes a folder and everything in it. */
  removeFolder(path: string): Promise<void>;
  /** Runs a command in a folder, its standard output thrown away, killed after `timeoutSeconds`. Rejects when it cannot start. */
  run(
    command: readonly string[],
    folder: string,
    timeoutSeconds: number,
  ): Promise<ScriptExit>;
  /** Whether a path is there. */
  exists(path: string): Promise<boolean>;
  /** A file's text as UTF-8. */
  readText(path: string): Promise<string>;
}

/** Where to look for mise: shutil.which and os.path.exists, the home folder and the working folder. */
export interface MiseLookup {
  /** The command's path on PATH, or null. */
  which(name: string): string | null;
  /** Whether a path is there. */
  exists(path: string): boolean;
  /** The home folder, for ~/.local/bin/mise. */
  home: string;
  /** The working folder now, which a relative path is taken from. */
  workingFolder(): string;
}

/** The two sync scripts the Refresh runs, besides the worklist. */
export interface SyncScriptPaths {
  /** sync_events.py, run with uv's Python through mise. */
  events: string;
  /** The Jira read: the command before its jira.json, such as [bun, .../jira/main.ts]. */
  jira: readonly string[];
}

/** One Jira page as the request answered it. */
export interface JiraPage {
  status: number;
  body: string;
}

/**
 * Fetches one Jira page with a GET. Rejects with an Error named as Python's
 * exception was (URLError when there is no answer, timeout when the answer
 * stops) when there is no page.
 */
export type JiraFetch = (
  url: string,
  headers: Record<string, string>,
  timeoutSeconds: number,
) => Promise<JiraPage>;

/** Everything the task tools need, filled by the service. */
export interface TaskToolPorts {
  configuration: Configuration;
  database: TaskDatabase;
  vault: VaultFiles;
  dashboardFiles: DashboardFiles;
  processes: SyncProcesses;
  mise: MiseLookup;
  scripts: SyncScriptPaths;
  /** The folder for Dashboard.md snapshots: ~/.claude/dashboard-snapshots. */
  snapshots: string;
  clock: Clock;
  log: Log;
}
