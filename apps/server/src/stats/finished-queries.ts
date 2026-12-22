import type { BusinessValue, Effort, FinishedTask } from "@atlas/core";
import { ClosedWork } from "@atlas/core";
import type { SQL } from "bun";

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
 * time zone. From `ClosedWork.RULES_FROM` on, an answered question and a
 * second copy of the same task on the same day count nothing; days before
 * it keep the count they had, so no XP already given falls.
 */
export class FinishedQueries {
  /** The tasks done in the window, and the value counts since the cutover. */
  static read(sql: SQL, range: FinishedRange): Promise<FinishedRead> {
    return sql.begin(async (transaction) => {
      await transaction`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
      const recent = await FinishedQueries.recent(transaction, range);
      const values = await FinishedQueries.values(transaction, range);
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

  /** The tasks done in the window, grouped by day, client, size and value. */
  private static recent(transaction: SQL, range: FinishedRange) {
    return transaction<FinishedRow[]>`
        WITH finished AS (
          SELECT i.id, i.client_id, i.effort::text AS effort, i.business_value::text AS business_value,
            i.summary LIKE ${ClosedWork.QUESTION_LIKE} AS question,
            lower(regexp_replace(btrim(i.title), '[[:space:]]+', ' ', 'g')) AS title_key,
            CASE WHEN i.done_on < min(h."on") THEN i.done_on
              ELSE COALESCE(min(COALESCE((h.at AT TIME ZONE ${range.timeZone})::date, h."on")), i.done_on)
            END AS day
          FROM dashboard_item i
          LEFT JOIN item_history h ON h.item_id = i.id AND h.kind = 'state' AND h."to" = 'done'
          WHERE i.state = 'done' AND (i.done_on IS NULL OR i.done_on >= ${range.from}::date - 1)
          GROUP BY i.id
        ), counted AS (
          SELECT *, row_number() OVER (PARTITION BY client_id, title_key, day, question IS TRUE ORDER BY id) AS copy FROM finished
        )
        SELECT day::text AS day, client_id, effort, business_value, count(*)::int AS count
        FROM counted
        WHERE day >= ${range.from}::date
          AND (day < ${ClosedWork.RULES_FROM}::date OR (question IS NOT TRUE AND copy = 1))
        GROUP BY day, client_id, effort, business_value
        ORDER BY day, client_id, effort, business_value`;
  }

  /** The value counts since the cutover, by client. */
  private static values(transaction: SQL, range: FinishedRange) {
    return transaction<ValueRow[]>`
        WITH finished AS (
          SELECT i.id, i.client_id, i.business_value::text AS business_value,
            i.summary LIKE ${ClosedWork.QUESTION_LIKE} AS question,
            lower(regexp_replace(btrim(i.title), '[[:space:]]+', ' ', 'g')) AS title_key,
            CASE WHEN i.done_on < min(h."on") THEN i.done_on
              ELSE COALESCE(min(COALESCE((h.at AT TIME ZONE ${range.timeZone})::date, h."on")), i.done_on)
            END AS day
          FROM dashboard_item i
          LEFT JOIN item_history h ON h.item_id = i.id AND h.kind = 'state' AND h."to" = 'done'
          WHERE i.state = 'done' AND (i.done_on IS NULL OR i.done_on >= ${range.cutover}::date - 1)
          GROUP BY i.id
        ), counted AS (
          SELECT *, row_number() OVER (PARTITION BY client_id, title_key, day, question IS TRUE ORDER BY id) AS copy FROM finished
        )
        SELECT client_id, business_value, count(*)::int AS count
        FROM counted
        WHERE day >= ${range.cutover}::date
          AND (day < ${ClosedWork.RULES_FROM}::date OR (question IS NOT TRUE AND copy = 1))
        GROUP BY client_id, business_value
        ORDER BY client_id, business_value`;
  }
}
