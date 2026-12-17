import type { RowCounts } from "./types";

/** Rows that may differ when the count and the copy were not taken at the same moment. */
const SMALL_DRIFT = 25;
const DRIFT_SHARE = 0.01;

/** Compares a restored copy with what the manifest says it held. */
export class RowCheck {
  /** Throws when a table is missing, or when its rows differ by more than writes in between explain. */
  static compare(name: string, expected: RowCounts, restored: RowCounts): void {
    for (const [table, rows] of Object.entries(expected)) {
      const found = restored[table];
      if (found === undefined)
        throw new Error(`the restored ${name} has no table ${table}`);
      const allowed = Math.max(SMALL_DRIFT, rows * DRIFT_SHARE);
      if (Math.abs(found - rows) > allowed || (rows > 0 && found === 0))
        throw new Error(
          `the restored ${name} has ${found} rows in ${table}, not ${rows}`,
        );
    }
  }
}
