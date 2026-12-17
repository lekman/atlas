/**
 * What the backup job (`apps/backup`) last did, from the status file it
 * writes. Health is open without a token, so this gives times and a count
 * and never a reason. A job that stopped writes nothing, so its age is what
 * shows that it stopped.
 */
import { readFileSync } from "node:fs";

const HOUR = 3_600_000;

/** How old each step's last good run may be: the job runs every hour, sends every day and tests every week. */
const LIMITS = {
  snapshotAt: 3 * HOUR,
  offsiteAt: 36 * HOUR,
  restoreTestedAt: 8 * 24 * HOUR,
} as const;

/** Health's `backup` part. */
export type BackupAnswer =
  | { enabled: false }
  | {
      enabled: true;
      /** Every step ran in time and the last run had no failure. */
      ok: boolean;
      snapshotAt: string | null;
      offsiteAt: string | null;
      restoreTestedAt: string | null;
      failures: number;
    };

/** Reads the backup job's status file for health. */
export class BackupHealth {
  static readonly #steps = Object.keys(LIMITS) as (keyof typeof LIMITS)[];

  /** The backup's health now, or not enabled without a file to read. */
  static read(path: string | undefined, now = Date.now()): BackupAnswer {
    if (!path) return { enabled: false };
    const status = BackupHealth.#status(path);
    const time = (step: keyof typeof LIMITS) => {
      const value = status?.[step];
      return typeof value === "string" ? value : null;
    };
    const failures = Array.isArray(status?.failures)
      ? status.failures.length
      : 0;
    // A step that never ran, or has no readable time, gives NaN, which is never in time.
    // Neither is a time ahead of the clock, which could hide that the job stopped.
    const inTime = BackupHealth.#steps.every((step) => {
      if (step === "offsiteAt" && status?.offsite === false) return true;
      const age = now - Date.parse(time(step) ?? "");
      return age >= 0 && age <= LIMITS[step];
    });
    return {
      enabled: true,
      ok: inTime && failures === 0,
      snapshotAt: time("snapshotAt"),
      offsiteAt: time("offsiteAt"),
      restoreTestedAt: time("restoreTestedAt"),
      failures,
    };
  }

  static #status(path: string): Record<string, unknown> | undefined {
    try {
      const status: unknown = JSON.parse(readFileSync(path, "utf8"));
      return typeof status === "object" && status !== null
        ? (status as Record<string, unknown>)
        : undefined;
    } catch {
      return undefined;
    }
  }
}
