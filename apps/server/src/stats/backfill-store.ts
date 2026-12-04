/**
 * Estimated history from before the task database: one row for each task
 * finished then, with its client, size and value and no title. An import
 * replaces the whole table; the stats read the rows before the cutover.
 */
import { lt, sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import {
  businessValues,
  efforts,
  type BusinessValue,
  type Effort,
  type FinishedTask,
} from "@atlas/core";

import type { AtlasDatabase } from "../database";

/** The estimated history, one row for each finished task. Read by `drizzle.config.ts` beside `schema.ts`. */
export const statsBackfill = sqliteTable(
  "stats_backfill",
  {
    /** The day it was finished, `YYYY-MM-DD`. */
    date: text().notNull(),
    /** The task database's client id. */
    clientId: text("client_id").notNull(),
    /** XS to XL, or null when unsized. */
    effort: text().$type<Effort>(),
    /** The task database's business value, or null when unset. */
    businessValue: text("business_value").$type<BusinessValue>(),
    /** 1 when the row is an estimate, 0 when it was recorded. */
    estimated: integer().notNull(),
  },
  (table) => [index("stats_backfill_date").on(table.date)],
);

/** One backfill row as the import writes it. */
export type BackfillRow = typeof statsBackfill.$inferInsert;

/** Reads and replaces the estimated history. */
export class BackfillStore {
  /** The rows before `until`, as finished tasks. A size or value the model does not know reads as unset. */
  static before(database: AtlasDatabase, until: string): FinishedTask[] {
    return database
      .select()
      .from(statsBackfill)
      .where(lt(statsBackfill.date, until))
      .all()
      .map((row) => ({
        day: row.date,
        clientId: row.clientId,
        effort: (efforts as readonly string[]).includes(row.effort ?? "")
          ? row.effort
          : null,
        value: (businessValues as readonly string[]).includes(
          row.businessValue ?? "",
        )
          ? row.businessValue
          : null,
      }));
  }

  /** Replaces every row with `rows`, in one transaction. */
  static replace(database: AtlasDatabase, rows: readonly BackfillRow[]): void {
    database.transaction((transaction) => {
      transaction.delete(statsBackfill).run();
      for (let start = 0; start < rows.length; start += 500)
        transaction
          .insert(statsBackfill)
          .values(rows.slice(start, start + 500))
          .run();
    });
  }

  /** How many rows the table holds. */
  static count(database: AtlasDatabase): number {
    return (
      database
        .select({ count: sql<number>`count(*)` })
        .from(statsBackfill)
        .get()?.count ?? 0
    );
  }
}
