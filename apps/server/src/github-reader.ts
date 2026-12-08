/**
 * Reads gh-events' two files and keeps what they say about pull requests
 * and issues. Set `ATLAS_GITHUB_STATE_DIR` to the folder that holds them;
 * without it the reader is off and the server behaves as before.
 *
 * - `registry.json` is read every 30 seconds, and when the folder changes
 *   (see `github-reader-registry.ts`).
 * - `events.jsonl` is tailed by the contract's rule (see
 *   `github-reader-tail.ts`). Every new line is recorded as an Atlas
 *   `signal` event, matched or not, and a line that matches a backlog item
 *   also as an `external` event on each item (see `github-reader-lines.ts`).
 * - The cursor and the keys already read are kept in SQLite, so a restart
 *   neither replays a line nor skips one (see `github-reader-store.ts`).
 *   After a restart the reader finishes a file rotated meanwhile only if it
 *   can list the folder and open that file; otherwise it starts on the new
 *   file. It logs only a folder it cannot list, not a rotated file that is
 *   missing or cannot be opened.
 *
 * The log holds counts only, never a repository, a number or a client.
 */
import type { Dataset } from "@atlas/core";

import { resolveGithub, withGithubDevelopment } from "./github-matching";
import { closeFile } from "./github-reader-files";
import { readerHealth, type GithubHealth } from "./github-reader-health";
import { factsOf } from "./github-reader-memory";
import { readRegistry, sweepAlerts } from "./github-reader-registry";
import {
  createReaderState,
  type GithubConnection,
  type GithubReaderOptions,
  type ReaderState,
} from "./github-reader-state";
import { readEvents } from "./github-reader-tail";
import {
  stopWatching,
  watchFolder,
  type Watching,
} from "./github-reader-watch";
import { failureName } from "./task-cache";

export { noGithubSource, type GithubHealth } from "./github-reader-health";
export type {
  GithubConnection,
  GithubReaderOptions,
} from "./github-reader-state";

/** The reader of one gh-events folder. */
export interface GithubReader {
  /** Gives the reader the dataset and the record path. Events are read only once connected. */
  connect(connection: GithubConnection): void;
  /** Reads the registry, then any new event lines. Never throws. */
  poll(): void;
  /** The dataset with real development tracking on every item the reader matches. */
  overlay(dataset: Dataset): Dataset;
  health(dataset: Dataset): GithubHealth;
  /** Calls `listener` when what the reader knows changed. Returns a way to stop. */
  subscribe(listener: () => void): () => void;
  /** Polls on a timer, and when the folder changes, until `stop`. */
  start(): void;
  stop(): void;
}

/** Reads the registry, the events and the open alerts. Returns whether what the reader knows changed. */
function readAll(state: ReaderState): boolean {
  let changed = false;
  try {
    changed = readRegistry(state);
    changed = readEvents(state) || changed;
    sweepAlerts(state);
  } catch (error) {
    state.log(
      `GitHub reader failed (${failureName(error)}); trying again on the next poll`,
    );
  }
  return changed;
}

/** Calls each listener, so one that throws neither stops the rest nor escapes `poll`. */
function notify(state: ReaderState, listeners: ReadonlySet<() => void>): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch (error) {
      state.log(`GitHub reader: a listener failed (${failureName(error)})`);
    }
  }
}

/** A reader of the gh-events folder in `options.directory`; call `start` to poll it. */
export function createGithubReader(options: GithubReaderOptions): GithubReader {
  const state = createReaderState(options);
  const { pollSeconds = 30 } = options;
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setInterval> | undefined;
  const watching: Watching = {};

  function poll() {
    if (readAll(state)) notify(state, listeners);
  }

  return {
    connect(next) {
      state.connection = next;
    },
    poll,
    overlay(dataset) {
      return withGithubDevelopment(
        dataset,
        resolveGithub(dataset, factsOf(state.memory, state.registry))
          .development,
      );
    },
    health: (dataset) => readerHealth(state, dataset),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start() {
      timer ??= setInterval(poll, pollSeconds * 1000);
      watchFolder(watching, state.directory, poll);
    },
    stop() {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
      stopWatching(watching);
      closeFile(state);
    },
  };
}
