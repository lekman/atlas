/**
 * The state one GitHub reader keeps between polls: its options, the latest
 * registry, the open events file and its cursor, and the counts health
 * reports. The parts of the reader share it.
 */
import type { AtlasEvent, Dataset } from "@atlas/core";

import type { AtlasDatabase } from "./database";
import type { Dispatcher } from "./dispatcher";
import type { Registry } from "./github-contract";
import { loadMemory, type ReaderMemory } from "./github-reader-memory";
import type { Happening } from "./github-signals";
import * as schema from "./schema";

/** How the reader reaches the rest of the server. */
export interface GithubConnection {
  /** The dataset events are matched against, as the API serves it. */
  dataset(): Dataset;
  /** Records an event the way `POST /api/events` does: stored, then streamed. */
  record(event: AtlasEvent, afterCommit?: Array<() => void>): void;
}

/** The options of `createGithubReader`. */
export interface GithubReaderOptions {
  /** The folder that holds `registry.json` and `events.jsonl`. */
  directory: string;
  database: AtlasDatabase;
  /** Seconds between reads. 30 unless set. */
  pollSeconds?: number;
  /** How many read keys to keep in SQLite. 5,000 unless set. */
  keptKeys?: number;
  /** Acts on each new signal. Leave out to record signals only. */
  dispatcher?: Dispatcher;
  /**
   * Record each alert already open in `registry.json` once, as a `swept`
   * signal, unless an `opened` line was read for it. Off unless set.
   */
  sweepOpenAlerts?: boolean;
  /** Where one-line notices go. `console.log` by default. */
  log?: (line: string) => void;
  now?: () => Date;
}

/** Where the next read of an events file starts. */
export interface Cursor {
  inode: string;
  offset: number;
}

/** An open events file and the inode it was opened as. */
export interface OpenFile {
  descriptor: number;
  inode: string;
}

/** Everything the parts of one reader share. */
export interface ReaderState {
  directory: string;
  database: AtlasDatabase;
  keptKeys: number;
  dispatcher: Dispatcher | undefined;
  sweepOpenAlerts: boolean;
  log: (line: string) => void;
  now: () => Date;
  connection: GithubConnection | undefined;
  registry: Registry | undefined;
  registryHash: string | undefined;
  registryError: string | null;
  /** The problem last logged for each file, so it is logged once. */
  problems: { registry?: string | undefined; events?: string | undefined };
  memory: ReaderMemory;
  counts: {
    signals: number;
    applied: number;
    unmatched: number;
    skipped: number;
    refused: number;
  };
  /** Registry changes that become signals once the reader is connected. */
  derived: Happening[];
  /**
   * The open events file, kept between polls so a rotated file is finished
   * before the new one is read.
   */
  file: OpenFile | undefined;
  cursor: Cursor | undefined;
  /** The rest of a line longer than a chunk is being skipped. */
  discarding: boolean;
}

/** A new reader's state, with what earlier runs left in SQLite. */
export function createReaderState({
  directory,
  database,
  keptKeys = 5000,
  dispatcher,
  sweepOpenAlerts = false,
  log = console.log,
  now = () => new Date(),
}: GithubReaderOptions): ReaderState {
  const stored = database.select().from(schema.githubCursor).get();
  return {
    directory,
    database,
    keptKeys,
    dispatcher,
    sweepOpenAlerts,
    log,
    now,
    connection: undefined,
    registry: undefined,
    registryHash: undefined,
    registryError: "registry.json has not been read yet",
    problems: {},
    memory: loadMemory(database),
    counts: { signals: 0, applied: 0, unmatched: 0, skipped: 0, refused: 0 },
    derived: [],
    file: undefined,
    cursor: stored ? { inode: stored.inode, offset: stored.offset } : undefined,
    discarding: false,
  };
}

/** Logs a problem once, until it changes or clears. */
export function report(
  state: ReaderState,
  kind: "registry" | "events",
  problem: string | undefined,
): void {
  if (problem && problem !== state.problems[kind])
    state.log(`GitHub ${kind}: ${problem}`);
  state.problems[kind] = problem;
}
