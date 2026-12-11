/**
 * The ports the Commander, Atlas, pull request, release and finance tools
 * need, which the adapters fill with requests, processes and files.
 */
import type {
  Clock,
  Configuration,
  Log,
  TaskDatabase,
  WorklistSource,
} from "../core/types";

/** Commander on the Mac mini, over HTTP, with commander.json's url and token. */
export interface CommanderClient {
  /**
   * One request: Commander's JSON answer, or null for an empty one. Rejects
   * with words that never carry the request or the token: "Commander
   * answered HTTP <code>", "Commander didn't answer; …", "Commander's
   * answer wasn't JSON", or what is wrong with commander.json.
   */
  request(
    method: "GET" | "POST",
    path: string,
    body?: unknown,
  ): Promise<unknown>;
}

/** The Atlas server, at atlas.json's https url. No token is sent: Serve names the caller. */
export interface AtlasServer {
  /**
   * GET of a path, with Atlas's JSON answer ({} for an empty one). Fills
   * `headers` with the answer's headers, names in lower case, when given.
   * Rejects with "Atlas answered HTTP <code>", "Atlas didn't answer; …" or
   * "Atlas's answer wasn't JSON".
   */
  get(
    path: string,
    headers?: Record<string, string>,
    timeoutSeconds?: number,
  ): Promise<unknown>;
  /**
   * GET within `seconds` for the whole request (curl's --max-time). Rejects
   * with "Atlas didn't answer in time", "… or refused (curl exit <n>)" or
   * "Atlas's answer wasn't JSON".
   */
  getWithin(path: string, seconds: number): Promise<unknown>;
  /** GET /api/hosts/network, whose missing atlas.json has its own words. */
  network(): Promise<unknown>;
  /** GET /api/questions?state=open ([] for an empty answer), with the request's own errors as they come. */
  openQuestions(): Promise<unknown>;
  /**
   * POST of an answer or a withdrawal to a question's path. Rejects with
   * "Atlas refused the answer (<code>)[: <error>]" or "Atlas didn't answer; …".
   */
  postAnswer(path: string, body: unknown): Promise<void>;
}

/** What `gh` printed, and how it ended. */
export interface GitHubRun {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/** GitHub, through `gh api graphql`. */
export interface GitHub {
  /** `gh api graphql <args>`, within `timeoutSeconds`. Rejects when gh cannot start or runs too long. */
  graphql(args: readonly string[], timeoutSeconds: number): Promise<GitHubRun>;
}

/** New ids for Commander requests. */
export interface Identifiers {
  /** A random UUID, as Python's `uuid.uuid4()` writes it. */
  uuid(): string;
}

/** The finance pack's files on this machine. */
export interface FinanceFiles {
  /** day.json's text (COMMANDER_DAY_CONFIG, or ~/.claude/commander/day.json); null when it cannot be read as UTF-8. */
  configuration(): Promise<string | null>;
  /** A path with "~" made the home folder. */
  expand(path: string): string;
  /** A file's text; null when nothing is there; rejects when it is there but cannot be read as UTF-8. */
  read(path: string): Promise<string | null>;
}

/** What the release check in the configuration folder's release_state.py read. */
export interface ReleaseRun {
  /** `release_branch()`. */
  branch: unknown;
  /** `read_repo(...)` for each entry of `matrix()`, or the row for one that failed. */
  rows: Record<string, unknown>[];
  /** `drift(row)` for each row the report judges without an error; null for the rest. */
  drift: (string[] | null)[];
}

/** The release check, run where release_state.py can run. */
export interface ReleaseCheck {
  /** Runs the check. Rejects with the check's own error message. */
  run(): Promise<ReleaseRun>;
}

/** Every port the Commander tools use, and whether this host only relays. */
export interface CommanderToolPorts {
  commander: CommanderClient;
  atlas: AtlasServer;
  github: GitHub;
  identifiers: Identifiers;
  finance: FinanceFiles;
  release: ReleaseCheck;
  tasks: TaskDatabase;
  worklist: WorklistSource;
  configuration: Configuration;
  clock: Clock;
  log: Log;
  /** DASHBOARD_RELAY_ONLY=1: send items as the page queued them, and refuse triage. */
  relayOnly: boolean;
}
