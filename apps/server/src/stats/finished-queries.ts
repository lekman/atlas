import type { SQL } from "bun";

import type { BusinessValue, Effort, FinishedTask } from "@atlas/core";

/** Finished tasks grouped by day, client, size and value. */
interface FinishedRow {
  day: string;
  client_id: string;
  effort: Effort | null;
  business_value: BusinessValue | null;
  count: number;
}

/** Finished tasks grouped by client and value, for the XP total. */
interface ValueRow {
  client_id: string;
  business_value: BusinessValue | null;
  count: number;
}

/** What the task database gives the stats. */
export interface FinishedRead {
  /** Each task first done on or after `from`, one entry per task. */
  recent: FinishedTask[];
  /** How many tasks of each client and value were first done on or after the cutover. */
  values: { clientId: string; value: BusinessValue | null; count: number }[];
}

/** Where to read from: the window for tallies and streaks, the cutover for the XP total. */
export interface FinishedRange {
  /** The time zone a done time's day is read in. */
  timeZone: string;
  /** The first day of the window, `YYYY-MM-DD`, never before the cutover. */
  from: string;
  /** The first day the task database counts, `YYYY-MM-DD`. */
  cutover: string;
}

/**
 * The task database's finished tasks, in one read-only transaction. A task
 * counts on the first day it reached `done`: the earliest state change to
 * `done`, its time read in the operator's time zone, or the history row's
 * own day when it has no time. A `done_on` earlier than that change's own
 * day was set by hand, and wins. A task with no such change counts on its
 * `done_on`. Only tasks that are done now count. Rows are grouped, so the
 * answer stays small however many tasks there are. The window starts one
 * day early on `done_on`, because the task tools may write it in another
 * time zone.
 */
export class FinishedQueries {
  /** The tasks done in the window, and the value counts since the cutover. */
  static read(sql: SQL, range: FinishedRange): Promise<FinishedRead> {
    return sql.begin(async (transaction) => {
      await transaction`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
      const recent = await transaction<FinishedRow[]>`
        WITH finished AS (
          SELECT i.client_id, i.effort::text AS effort, i.business_value::text AS business_value,
            CASE WHEN i.done_on < min(h."on") THEN i.done_on
              ELSE COALESCE(min(COALESCE((h.at AT TIME ZONE ${range.timeZone})::date, h."on")), i.done_on)
            END AS day
          FROM dashboard_item i
          LEFT JOIN item_history h ON h.item_id = i.id AND h.kind = 'state' AND h."to" = 'done'
          WHERE i.state = 'done' AND (i.done_on IS NULL OR i.done_on >= ${range.from}::date - 1)
          GROUP BY i.id
        )
        SELECT day::text AS day, client_id, effort, business_value, count(*)::int AS count
        FROM finished
        WHERE day >= ${range.from}::date
        GROUP BY day, client_id, effort, business_value
        ORDER BY day, client_id, effort, business_value`;
      const values = await transaction<ValueRow[]>`
        WITH finished AS (
          SELECT i.client_id, i.business_value::text AS business_value,
            CASE WHEN i.done_on < min(h."on") THEN i.done_on
              ELSE COALESCE(min(COALESCE((h.at AT TIME ZONE ${range.timeZone})::date, h."on")), i.done_on)
            END AS day
          FROM dashboard_item i
          LEFT JOIN item_history h ON h.item_id = i.id AND h.kind = 'state' AND h."to" = 'done'
          WHERE i.state = 'done' AND (i.done_on IS NULL OR i.done_on >= ${range.cutover}::date - 1)
          GROUP BY i.id
        )
        SELECT client_id, business_value, count(*)::int AS count
        FROM finished
        WHERE day >= ${range.cutover}::date
        GROUP BY client_id, business_value
        ORDER BY client_id, business_value`;
      return {
        recent: [...recent].flatMap((row) =>
          Array.from({ length: Number(row.count) }, () => ({
            day: row.day,
            clientId: row.client_id,
            effort: row.effort,
            value: row.business_value,
          })),
        ),
        values: [...values].map((row) => ({
          clientId: row.client_id,
          value: row.business_value,
          count: Number(row.count),
        })),
      };
    });
  }
}
