/**
 * When the backup becomes a signal: one `failing` when it stops being
 * healthy, one `cleared` with the same key once it is healthy again, and
 * nothing while it stays as it is. Health is open without a token, so the
 * texts are fixed and carry no reason, path or error.
 */
import type { BackupSignalEvent } from "@atlas/core";

import type { BackupAnswer } from "./backup-health";

/** A spell of failing that is still open: its key and when it began. */
export interface OpenBackupSpell {
  key: string;
  /** When the spell began, ISO 8601. */
  since: string;
}

/** Decides what a backup check records. */
export class BackupAlert {
  /** The text of the signal that opens a spell. */
  static readonly failingText =
    "The Mac mini's backup is failing. Check its status file.";

  /** The text of the signal that closes a spell. */
  static readonly clearedText = "The backup works again.";

  /** The key of a spell that began at `since`. */
  static keyOf(since: string): string {
    return `atlas:backup:${since}`;
  }

  /**
   * The signal a check records, or null when the backup stays as it was or
   * is not configured. With no open spell the backup counts as healthy, so
   * the first failing check opens one.
   */
  static next(
    open: OpenBackupSpell | null,
    answer: BackupAnswer,
    now: Date,
  ): BackupSignalEvent | null {
    if (!answer.enabled) return null;
    const at = now.toISOString();
    if (!answer.ok && !open)
      return BackupAlert.signal("failing", BackupAlert.keyOf(at), at);
    if (answer.ok && open) return BackupAlert.signal("cleared", open.key, at);
    return null;
  }

  /** One backup signal with its fixed text. */
  static signal(
    event: BackupSignalEvent["event"],
    key: string,
    at: string,
  ): BackupSignalEvent {
    return {
      type: "signal",
      source: "atlas",
      key,
      kind: "backup",
      event,
      client: null,
      recordIds: [],
      at,
      text:
        event === "failing" ? BackupAlert.failingText : BackupAlert.clearedText,
    };
  }
}
