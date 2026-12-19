// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { ItemLogEntry } from "@atlas/core";

import type { TaskRecords } from "../task-source";
import { ReadNotes } from "./read-notes";
import {
  itemLogLimit,
  type TaskCache,
  type TaskCacheOptions,
  type TaskHealth,
} from "./types";

/**
 * Keeps the task source's last read in memory and reads it again on a
 * timer. Pages and tools read the cache, never the task database itself,
 * so a slow or missing database never holds up a request.
 *
 * When a read fails, the cache keeps the last good read and says so in its
 * health. Before the first good read there is nothing to keep, and the
 * server serves SQLite alone. The log holds counts and error codes only,
 * never a task's text or a password.
 */
export class TaskCaches {
  /** A cache over `source`. It reads only when asked, or on the timer once started. */
  static create({
    source,
    pollSeconds,
    log = console.log,
    now = () => new Date(),
  }: TaskCacheOptions): TaskCache {
    let records: TaskRecords | undefined;
    let hash: string | undefined;
    let lastRefresh: string | null = null;
    let ok = false;
    let failing = false;
    let reading: Promise<boolean> | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const listeners = new Set<() => void>();

    async function read(): Promise<boolean> {
      try {
        const next = await source.read();
        const nextHash = ReadNotes.fingerprint(next);
        const changed = nextHash !== hash;
        records = next;
        hash = nextHash;
        lastRefresh = now().toISOString();
        ok = true;
        if (failing || changed)
          log(
            `task source: ${next.clients.length} clients, ${next.workstreams.length} workstreams, ${next.items.length} items, ${next.skipped} rows skipped`,
          );
        failing = false;
        if (changed) for (const listener of listeners) listener();
        return changed;
      } catch (error) {
        ok = false;
        if (!failing)
          log(
            `task source unreachable (${ReadNotes.failureName(error)}); ${records ? "keeping the last read" : "serving SQLite only"}, retrying every ${pollSeconds} s`,
          );
        failing = true;
        return false;
      }
    }

    function refresh(): Promise<boolean> {
      // One read at a time; a poll that comes during a slow read waits for it.
      reading ??= read().finally(() => {
        reading = undefined;
      });
      return reading;
    }

    return {
      current: () => records,
      refresh,
      readItemLog: (itemId) =>
        TaskCaches.itemLog({ source, log }, records, itemId),
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      health: () => TaskCaches.health(records, lastRefresh, ok),
      start() {
        timer ??= setInterval(() => void refresh(), pollSeconds * 1000);
      },
      stop() {
        if (timer !== undefined) clearInterval(timer);
        timer = undefined;
      },
    };
  }

  /** One item's log, for an item the last good read held. */
  static async itemLog(
    { source, log }: Required<Pick<TaskCacheOptions, "source" | "log">>,
    records: TaskRecords | undefined,
    itemId: string,
  ): Promise<ItemLogEntry[]> {
    if (!source.readItemLog) return [];
    if (!records?.items.some((item) => item.id === itemId)) return [];
    try {
      return await source.readItemLog(itemId, itemLogLimit);
    } catch (error) {
      log(`item log unreadable (${ReadNotes.failureName(error)})`);
      throw error;
    }
  }

  /** The health of a cache with these records, as counts only. */
  static health(
    records: TaskRecords | undefined,
    lastRefresh: string | null,
    ok: boolean,
  ): TaskHealth {
    return {
      source: "postgres",
      clients: records?.clients.length ?? 0,
      items: records?.items.length ?? 0,
      skipped: records?.skipped ?? 0,
      lastRefresh,
      ok,
    };
  }
}

/** A cache over a task source; see `TaskCaches.create`. */
export const createTaskCache = (options: TaskCacheOptions): TaskCache =>
  TaskCaches.create(options);
