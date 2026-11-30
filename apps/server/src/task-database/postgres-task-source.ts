import { SQL } from "bun";

import {
  mapItemLogRows,
  mapTaskRows,
  RecentActions,
  type TaskSource,
} from "../task-source";
import { TaskQueries } from "./task-queries";
import { connectionTimeoutSeconds, type TaskDatabaseSettings } from "./types";

/** The task database as a task source: Postgres, read with Bun's built-in SQL client. Atlas only reads it. */
export class PostgresTaskSource {
  /**
   * A task source that reads Postgres. One connection, closed when idle, so
   * a poll every half minute holds nothing open between reads. Each read
   * takes the actions of the last `RecentActions.windowMinutes`.
   */
  static of(settings: TaskDatabaseSettings): TaskSource {
    let sql: SQL | undefined;
    async function connection(): Promise<SQL> {
      if (!sql) {
        const password = settings.password ? await settings.password() : "";
        sql = new SQL({
          adapter: "postgres",
          hostname: settings.hostname,
          port: settings.port,
          database: settings.database,
          username: settings.username,
          password,
          max: 1,
          idleTimeout: 10,
          connectionTimeout: connectionTimeoutSeconds,
        });
      }
      return sql;
    }
    return {
      async read() {
        const since = RecentActions.since(new Date());
        return mapTaskRows(
          await TaskQueries.rows(await connection(), since),
          since,
        );
      },
      async readItemLog(itemId, limit) {
        return mapItemLogRows(
          await TaskQueries.itemLog(await connection(), itemId, limit),
        );
      },
    };
  }
}

/** A task source that reads Postgres; see `PostgresTaskSource.of`. */
export const postgresTaskSource = (
  settings: TaskDatabaseSettings,
): TaskSource => PostgresTaskSource.of(settings);
