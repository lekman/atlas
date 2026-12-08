import { IsoDate, TaskHistoryEntry, TrackerReference } from "@atlas/core";

import type { TaskClaim } from "../types";
import type { HistoryRow } from "./types";

/**
 * Single values read from task database rows: a time, a tracker, the
 * history kinds the core model keeps. A value that does not match comes
 * back absent, so one bad column never loses its row.
 */
export class RowValues {
  /** The fields of a row that hold a value, so an empty column reads as absent. */
  static present<Row extends Record<string, unknown>>(
    row: Row,
  ): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(row).filter(
        ([, value]) => value !== null && value !== undefined,
      ),
    );
  }

  /** The tracker as the core model holds it, or nothing when it does not match. */
  static tracker(value: unknown): TrackerReference | undefined {
    let parsed = value;
    if (typeof value === "string") {
      try {
        parsed = JSON.parse(value);
        // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: a column that is not JSON reads as no tracker, as a value in another shape does
      } catch {
        return undefined;
      }
    }
    const result = TrackerReference.safeParse(parsed);
    return result.success ? result.data : undefined;
  }

  /** A time as ISO 8601, or nothing when it is missing or not a time. */
  static time(value: Date | string | null): string | undefined {
    if (value === null) return undefined;
    const time = value instanceof Date ? value : new Date(value);
    return Number.isNaN(time.getTime()) ? undefined : time.toISOString();
  }

  /** Claims with a time first, earliest first; then those without, by item id. */
  static byClaimTime(left: TaskClaim, right: TaskClaim): number {
    if (left.claimedAt && right.claimedAt)
      return (
        left.claimedAt.localeCompare(right.claimedAt) ||
        left.itemId.localeCompare(right.itemId)
      );
    if (left.claimedAt) return -1;
    if (right.claimedAt) return 1;
    return left.itemId.localeCompare(right.itemId);
  }

  /**
   * The added and moved entries of an item's history, oldest first. The core
   * model keeps only those two kinds. A `from` that is not a date is left
   * out, and an entry that still does not match is dropped.
   */
  static history(rows: readonly HistoryRow[]): TaskHistoryEntry[] {
    const entries: TaskHistoryEntry[] = [];
    for (const row of rows) {
      if (row.kind !== "added" && row.kind !== "moved") continue;
      const from =
        row.from && IsoDate.safeParse(row.from).success ? row.from : undefined;
      const entry = TaskHistoryEntry.safeParse({
        kind: row.kind,
        on: row.on,
        ...(from ? { from } : {}),
      });
      if (entry.success) entries.push(entry.data);
    }
    return entries;
  }
}
