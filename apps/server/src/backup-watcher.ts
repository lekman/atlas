/**
 * Watches the backup job's status file (see `backup-health.ts`) and
 * records a `failing` signal once when the backup stops being healthy, and
 * a `cleared` signal once when it is healthy again. It checks when it
 * starts and every ten minutes. While a spell is open, the backup is on
 * `GET /api/digest`, the list of what needs you.
 *
 * The log holds failure names only, never a path or a reason.
 */
import type { AtlasEvent } from "@atlas/core";

import { BackupAlert, type OpenBackupSpell } from "./backup-alert";
import { BackupHealth } from "./backup-health";
import { BackupSpells } from "./backup-spells";
import type { AtlasDatabase } from "./database";
import { failureName } from "./task-cache";

/** How the watcher records an event. */
export interface BackupConnection {
  record(event: AtlasEvent): unknown;
}

/** One entry of `GET /api/digest` while the backup is failing. */
export interface BackupDigestEntry {
  kind: "backup";
  /** When the spell began, ISO 8601. */
  since: string;
  text: string;
}

/** What the watcher reads and how often. */
export interface BackupWatcherOptions {
  database: AtlasDatabase;
  /** The status file the backup job writes. */
  statusFile: string;
  /** Minutes between checks. 10 unless set. */
  checkMinutes?: number;
  log?: (line: string) => void;
  now?: () => Date;
}

/** Turns the backup's health into signals, once per change. */
export class BackupWatcher {
  readonly #options: BackupWatcherOptions;
  #connection: BackupConnection | undefined;
  /** The open spell; undefined until the event log has been read. */
  #open: OpenBackupSpell | null | undefined;
  #timer: ReturnType<typeof setInterval> | undefined;

  /** A watcher on one status file; it records nothing until connected. */
  constructor(options: BackupWatcherOptions) {
    this.#options = options;
  }

  /** Sets how signals are recorded. */
  connect(connection: BackupConnection): void {
    this.#connection = connection;
  }

  /**
   * Reads the backup's health and records a signal when it changed. A
   * signal that could not be recorded leaves the state as it was, so the
   * next check tries again. Never throws.
   */
  check(): void {
    const { database, statusFile, log = console.log } = this.#options;
    try {
      if (!this.#connection) return;
      const now = this.#options.now?.() ?? new Date();
      if (this.#open === undefined) this.#open = BackupSpells.open(database);
      const answer = BackupHealth.read(statusFile, now.getTime());
      const signal = BackupAlert.next(this.#open, answer, now);
      if (!signal) return;
      this.#connection.record(signal);
      this.#open =
        signal.event === "failing"
          ? { key: signal.key, since: signal.at }
          : null;
    } catch (error) {
      log(`backup watcher failed on a check (${failureName(error)})`);
    }
  }

  /** The failing backup, while a spell is open; otherwise nothing. */
  digest(): BackupDigestEntry[] {
    const open = this.#open;
    if (!open) return [];
    return [
      { kind: "backup", since: open.since, text: BackupAlert.failingText },
    ];
  }

  /** Checks now, then every `checkMinutes`. */
  start(): void {
    this.check();
    const minutes = this.#options.checkMinutes ?? 10;
    this.#timer ??= setInterval(() => this.check(), minutes * 60_000);
  }

  /** Stops the checks. */
  stop(): void {
    if (this.#timer !== undefined) clearInterval(this.#timer);
    this.#timer = undefined;
  }
}
