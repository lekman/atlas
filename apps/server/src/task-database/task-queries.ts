import type { SQL } from "bun";

import type {
  ActionRow,
  ClientRow,
  HistoryRow,
  ItemLogRow,
  ItemRow,
  TaskRows,
  WorkstreamRow,
} from "../task-source";

/**
 * The reads Atlas makes of the task database, each in a read-only
 * transaction. Dates are read as `YYYY-MM-DD` text, so the server's time
 * zone can never move a day.
 */
export class TaskQueries {
  /**
   * Reads every row Atlas needs in one read-only transaction, so an item never
   * names a workstream from a later moment than its own. The order is fixed,
   * so two equal reads hash the same. With `since`, it also reads the
   * actions taken on open items from then on (`TaskQueries.actions`).
   */
  static rows(sql: SQL, since?: Date): Promise<TaskRows> {
    return sql.begin(async (transaction) => {
      await transaction`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
      const clients = await transaction<ClientRow[]>`
        SELECT id, classification::text, boundary, name, home
        FROM client
        ORDER BY "order" NULLS LAST, id`;
      const workstreams = await transaction<WorkstreamRow[]>`
        SELECT id, classification::text, boundary, client_id, title, summary, "order"
        FROM workstream
        ORDER BY client_id, "order" NULLS LAST, id`;
      const items = await transaction<ItemRow[]>`
        SELECT id, classification::text, boundary, client_id, requirement_id,
          workstream_id, title, summary, state::text, priority::text, tracker,
          effort::text, scheduled_for::text, blocked, done_on::text, details_id,
          claim_by, claim_at
        FROM dashboard_item
        WHERE state <> 'dropped'
        ORDER BY id`;
      const history = await transaction<HistoryRow[]>`
        SELECT h.item_id, h.kind::text, h."on"::text, h."from"
        FROM item_history h
        JOIN dashboard_item i ON i.id = h.item_id AND i.state <> 'dropped'
        WHERE h.kind IN ('added', 'moved')
        ORDER BY h.item_id, h."on", h.at NULLS FIRST, h.id`;
      const actions = since
        ? await TaskQueries.actions(transaction, since)
        : undefined;
      return {
        clients: [...clients],
        workstreams: [...workstreams],
        items: [...items],
        history: [...history],
        ...(actions ? { actions } : {}),
      };
    });
  }

  /**
   * The latest time each author acted on each open item since `since`: a
   * log entry, or a change of state or fields in the history. One query,
   * bounded by time, so a poll reads only the last window of the log and
   * never a whole item's log. Moves, additions, claims and releases are
   * not work on the item and are left out.
   */
  static async actions(sql: SQL, since: Date): Promise<ActionRow[]> {
    const rows = await sql<ActionRow[]>`
      SELECT acted.item_id, acted."by", max(acted.at) AS at
      FROM (
        SELECT l.item_id, l."by", l.at
        FROM item_log l
        WHERE l.at >= ${since.toISOString()}::timestamptz AND l."by" IS NOT NULL
        UNION ALL
        SELECT h.item_id, h."by", h.at
        FROM item_history h
        WHERE h.kind IN ('state', 'edited')
          AND h.at >= ${since.toISOString()}::timestamptz AND h."by" IS NOT NULL
      ) acted
      JOIN dashboard_item i ON i.id = acted.item_id
        AND i.state NOT IN ('done', 'dropped')
      GROUP BY acted.item_id, acted."by"
      ORDER BY at DESC, acted.item_id, acted."by"`;
    return [...rows];
  }

  /**
   * One item's log, newest first, in a read-only transaction. `by` is a
   * keyword in SQL, so the column is quoted.
   */
  static itemLog(
    sql: SQL,
    itemId: string,
    limit: number,
  ): Promise<ItemLogRow[]> {
    return sql.begin(async (transaction) => {
      await transaction`SET TRANSACTION READ ONLY`;
      const rows = await transaction<ItemLogRow[]>`
        SELECT at, status::text, note, "by"
        FROM item_log
        WHERE item_id = ${itemId}
        ORDER BY at DESC
        LIMIT ${limit}`;
      return [...rows];
    });
  }
}

/** Every row Atlas needs; see `TaskQueries.rows`. */
export const readTaskRows = (sql: SQL, since?: Date): Promise<TaskRows> =>
  TaskQueries.rows(sql, since);

/** One item's log; see `TaskQueries.itemLog`. */
export const readItemLogRows = (
  sql: SQL,
  itemId: string,
  limit: number,
): Promise<ItemLogRow[]> => TaskQueries.itemLog(sql, itemId, limit);
