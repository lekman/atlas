/** The task cache's shape and its health report. Types and typed constants only. */
import type { ItemLogEntry } from "@atlas/core";

import type { TaskRecords, TaskSource } from "../task-source";

/** The most item log entries one request returns. */
export const itemLogLimit = 200;

/** What `GET /api/health` reports about the task source. Counts only. */
export interface TaskHealth {
  source: "postgres" | "none";
  clients: number;
  items: number;
  /** Rows the last read left out because they did not match the core model. */
  skipped: number;
  /** When the last good read finished, or `null` before the first. */
  lastRefresh: string | null;
  /** Whether the last read succeeded. */
  ok: boolean;
}

/** The task source's last read, kept in memory and read again on a timer. */
export interface TaskCache {
  /** The last good read, or `undefined` before the first. */
  current(): TaskRecords | undefined;
  /** Reads the source now. Resolves to whether the records changed. Never throws. */
  refresh(): Promise<boolean>;
  /**
   * One item's log, newest first. Empty when the last good read did not
   * hold the item, as for a client the source does not cover, or when the
   * source keeps no log. Rejects when the source cannot be read.
   */
  readItemLog(itemId: string): Promise<ItemLogEntry[]>;
  /** Calls `listener` after each read that changed the records. Returns a way to stop. */
  subscribe(listener: () => void): () => void;
  health(): TaskHealth;
  /** Reads on a timer until `stop`. */
  start(): void;
  stop(): void;
}

/** What a task cache reads, how often, and where it writes its notices. */
export interface TaskCacheOptions {
  source: TaskSource;
  /** Seconds between reads. */
  pollSeconds: number;
  /** Where one-line notices go. `console.log` by default. */
  log?: (line: string) => void;
  now?: () => Date;
}

/** The health reported when no task source is configured. */
export const noTaskSource: TaskHealth = {
  source: "none",
  clients: 0,
  items: 0,
  skipped: 0,
  lastRefresh: null,
  ok: true,
};
