/**
 * The session reader's options, and the settings and state its parts share
 * between polls.
 */
import { hostname } from "node:os";
import { dirname, join } from "node:path";

import type { AtlasEvent, Dataset } from "@atlas/core";

import type { AtlasDatabase } from "./database";
import { notReadYet, type SessionHealth } from "./session-health";
import type { LimitedSession } from "./session-limit-signal";
import type { SessionFolder } from "./session-live";
import { processIsAlive } from "./session-directory";
import type { AgentSessionState } from "./session-state";
import { createLimitReader, type LimitReader } from "./session-transcript";

/** How the reader reaches the rest of the server. */
export interface SessionConnection {
  /** The dataset sessions are matched against, as the API serves it. */
  dataset(): Dataset;
  /** Records an event the way `POST /api/events` does: stored, then streamed. */
  record(event: AtlasEvent): void;
}

/** What `createSessionReader` takes. */
export interface SessionReaderOptions {
  /**
   * The folder that holds Claude Code's `<pid>.json` session files. Its
   * sibling `projects/` is read for transcripts. Ignored when `folders` is set.
   */
  directory?: string;
  /** One entry per Claude Code configuration folder, for several accounts. */
  folders?: readonly SessionFolder[];
  database: AtlasDatabase;
  /** Seconds between reads. 5 unless set. */
  pollSeconds?: number;
  /** Hours a docked agent stays after its session ends. 24 unless set. */
  forgetHours?: number;
  /** Whether a process is alive. `processIsAlive` unless set. */
  isAlive?: (pid: number) => boolean;
  /** The host name docked agents get. This machine's unless set. */
  host?: string;
  /** Where one-line notices go. `console.log` by default. */
  log?: (line: string) => void;
  now?: () => Date;
  /** The time zone of the reset time in a usage-limit note. This machine's unless set. */
  timeZone?: string;
  /** Called once when a session enters the `limited` state, after its signal is recorded. */
  onUsageLimit?: (
    session: LimitedSession,
    connection: SessionConnection,
  ) => void;
}

/** The reader's settings, with defaults filled in, and its state between polls. */
export interface SessionReaderContext {
  readonly database: AtlasDatabase;
  readonly folders: readonly SessionFolder[];
  readonly forgetHours: number;
  readonly isAlive: (pid: number) => boolean;
  readonly host: string;
  readonly log: (line: string) => void;
  readonly now: () => Date;
  readonly timeZone: string | undefined;
  readonly onUsageLimit: SessionReaderOptions["onUsageLimit"];
  readonly limitOf: LimitReader;
  readonly listeners: Set<() => void>;
  connection: SessionConnection | undefined;
  health: SessionHealth;
  /** The problem last logged, so each is logged once. */
  reported: string | null;
  /** What `agentSessions` gives: the last read that worked, or `undefined`. */
  agentStates: Map<string, AgentSessionState> | undefined;
  /** The states the read in progress has applied, kept once it finishes. */
  pending: Map<string, AgentSessionState>;
}

/** The folders to read: `folders`, else the one `directory`, else none. */
function foldersOf(options: SessionReaderOptions): readonly SessionFolder[] {
  if (options.folders) return options.folders;
  if (!options.directory) return [];
  return [
    {
      account: null,
      sessions: options.directory,
      projects: join(dirname(options.directory), "projects"),
    },
  ];
}

/** A new reader's context, before its first read. */
export function createReaderContext(
  options: SessionReaderOptions,
): SessionReaderContext {
  const log = options.log ?? console.log;
  return {
    database: options.database,
    folders: foldersOf(options),
    forgetHours: options.forgetHours ?? 24,
    isAlive: options.isAlive ?? processIsAlive,
    host: options.host ?? hostname(),
    log,
    now: options.now ?? (() => new Date()),
    timeZone: options.timeZone,
    onUsageLimit: options.onUsageLimit,
    limitOf: createLimitReader(log),
    listeners: new Set(),
    connection: undefined,
    health: notReadYet,
    reported: null,
    agentStates: undefined,
    pending: new Map(),
  };
}
