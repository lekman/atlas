/**
 * The ports the dashboard host's rules need, which the service fills with
 * real processes, files and requests, and the specs fill with fakes.
 */

/** The time, and waiting, as the rules see them. */
export interface Clock {
  /** The time now. */
  now(): Date;
  /** Waits this many seconds. */
  sleep(seconds: number): Promise<void>;
  /** Seconds on a clock that never goes back, for deadlines. */
  monotonic(): number;
}

/** Where the host writes a line for the person reading its log (stderr). */
export interface Log {
  /** Writes the parts, joined by spaces, after the host's tag. */
  write(...parts: unknown[]): void;
}

/** What one tool call answers, as MCP sends it. */
export interface ToolAnswer {
  content: { type: "text"; text: string }[];
  structuredContent?: unknown;
  isError: boolean;
}

/** One tool's code: its arguments in, its answer out. Never rejects. */
export type ToolHandler = (
  args: Record<string, unknown>,
) => Promise<ToolAnswer>;

/** A tool's description as `tools/list` gives it. */
export interface ToolDescription {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: Record<string, boolean>;
}

/** What `hc` printed when it ran with input: its exit code and its output. */
export interface HcRun {
  exitCode: number;
  stdout: Uint8Array;
}

/**
 * herdr-core's `hc` command. Each method checks that `hc` is installed
 * first and rejects with `HerdrError` when it is not.
 */
export interface Hc {
  /**
   * Runs `hc` and resolves with what it printed. Rejects with `HerdrError`
   * and hc's own message when it fails, and with `HerdrTimeout` when it runs
   * past `timeoutSeconds`.
   */
  text(args: readonly string[], timeoutSeconds: number): Promise<string>;
  /** Runs `hc` and resolves with its output; an exit code other than 0 gives empty bytes. Rejects with `HerdrError` on a timeout. */
  bytes(args: readonly string[], timeoutSeconds: number): Promise<Uint8Array>;
  /** Runs `hc` with `data` on its standard input. Rejects with `HerdrTimeout` past `timeoutSeconds`. */
  withInput(
    args: readonly string[],
    data: Uint8Array,
    timeoutSeconds: number,
  ): Promise<HcRun>;
  /** Whether `hc` is there to run. */
  installed(): boolean;
  /**
   * Runs `hc` for as long as it runs, calling `line` for each line it
   * prints, and resolves when it stops. Never rejects.
   */
  follow(args: readonly string[], line: (text: string) => void): Promise<void>;
}

/** tasks.json: the task database's address, and which clients live there. */
export interface TasksConfiguration {
  url: string;
  keychainService?: string;
  by?: string;
  /** Database client id to the page's customer key. */
  clients: Record<string, string>;
  [key: string]: unknown;
}

/** The task database, reached through its MCP server. */
export interface TaskDatabase {
  /** tasks.json, or null when there is none. Rejects with `TasksError` when it lacks a url or clients. */
  configuration(): Promise<TasksConfiguration | null>;
  /** One tools/call to the tasks server: the tool's JSON answer, or its text when that is not JSON. Rejects with `TasksError`. */
  call(
    configuration: TasksConfiguration,
    tool: string,
    args: Record<string, unknown>,
  ): Promise<unknown>;
}

/** clients.json: the client maps, each always there, with "other" in names. */
export interface ClientMaps {
  /** A Dashboard.md client heading, in lower case, to the page's customer key. */
  headings: Record<string, string>;
  /** A customer key to the name Commander shows. */
  names: Record<string, string>;
  /** A customer key to the GitHub organisation its pull requests are in. */
  githubOrgs: Record<string, string>;
}

/** Where the host's configuration and the vault are. */
export interface Configuration {
  /** The configuration folder (DASHBOARD_HOME). */
  readonly folder: string;
  /** The vault that holds Dashboard.md (DASHBOARD_VAULT). */
  readonly vault: string;
  /** The vault's Dashboard.md. */
  readonly dashboard: string;
  /** A file in the configuration folder. */
  file(name: string): string;
  /** clients.json, read again when it changes. */
  clients(): Promise<ClientMaps>;
}

/** The worklist document `worklist` and `sync_now` give: Dashboard.md merged with the task database. */
export interface WorklistDocument {
  vault: string;
  syncedAt: string;
  sourceModifiedAt: string;
  /** Each item in the page's shape: ref, customer, title, band, day, done, key, link, details, … */
  items: Record<string, unknown>[];
  /** {ok, clients} or {ok: false, error}. */
  database: Record<string, unknown>;
  /** The refs of tasks that are questions for the operator, left out of the items, so the day's progress can leave them out too. */
  questions?: string[];
}

/** Reads the worklist now (Python's `tasks_doc(host_config.DASHBOARD)`). */
export interface WorklistSource {
  /** The worklist as it is now. */
  document(): Promise<WorklistDocument>;
}
