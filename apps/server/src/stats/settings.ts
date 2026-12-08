import { homedir } from "node:os";
import { join } from "node:path";

/** Where the map's stats come from, and the day they count in. */
export interface StatsSettings {
  /** The operator's time zone, which decides what today is: `ATLAS_TIME_ZONE`. */
  timeZone: string;
  /** The day log: `ATLAS_CAPACITY_FILE`. */
  capacityFile: string;
  /**
   * The cutover, `YYYY-MM-DD`: `ATLAS_BACKFILL_UNTIL`. Estimated history
   * counts before it, the task database from it on, so no task counts twice.
   */
  backfillUntil: string;
}

/** The operator's time zone unless `ATLAS_TIME_ZONE` says otherwise. */
const defaultTimeZone = "Europe/Stockholm";
/** The first day the task database's items count. */
const defaultCutover = "2026-11-01";

/** Reads the stats settings from the environment. */
export class StatsSettingsReader {
  /** The settings, each with its default. A bad time zone or date throws, as other settings do. */
  static read(
    environment: Record<string, string | undefined>,
    home: string = homedir(),
  ): StatsSettings {
    const timeZone = environment.ATLAS_TIME_ZONE?.trim() || defaultTimeZone;
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone });
    } catch (error) {
      throw new Error(
        "ATLAS_TIME_ZONE must be a time zone such as Europe/Stockholm",
        { cause: error },
      );
    }
    const backfillUntil =
      environment.ATLAS_BACKFILL_UNTIL?.trim() || defaultCutover;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(backfillUntil) ||
      Number.isNaN(Date.parse(backfillUntil))
    )
      throw new Error("ATLAS_BACKFILL_UNTIL must be a date, YYYY-MM-DD");
    return {
      timeZone,
      capacityFile:
        environment.ATLAS_CAPACITY_FILE?.trim() ||
        join(home, ".claude", "commander", "capacity.jsonl"),
      backfillUntil,
    };
  }
}
