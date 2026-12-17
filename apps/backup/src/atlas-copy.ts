import { Database } from "bun:sqlite";

import type { RowCounts } from "./types";

/** Copies and checks the Atlas database, a SQLite file the server has open. */
export class AtlasCopy {
  /** Writes a whole copy to a new file. The server can go on writing while it runs. */
  static take(source: string, target: string): void {
    const database = new Database(source, { readonly: true });
    try {
      database.run("PRAGMA busy_timeout = 10000");
      database.query("VACUUM INTO ?").run(target);
    } finally {
      database.close();
    }
  }

  /** Checks a copy's integrity and counts its rows. Throws when it is damaged or has no tables. */
  static check(path: string): RowCounts {
    const database = new Database(path, { readonly: true });
    try {
      const integrity = database
        .query<{ integrity_check: string }, []>("PRAGMA integrity_check")
        .get()?.integrity_check;
      if (integrity !== "ok")
        throw new Error("the Atlas copy failed its integrity check");
      const tables = database
        .query<{ name: string }, []>(
          "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
        )
        .all();
      if (tables.length === 0) throw new Error("the Atlas copy has no tables");
      return Object.fromEntries(
        tables.map(({ name }) => [name, AtlasCopy.#rows(database, name)]),
      );
    } finally {
      database.close();
    }
  }

  static #rows(database: Database, table: string): number {
    const quoted = `"${table.replaceAll('"', '""')}"`;
    return (
      database
        .query<{ rows: number }, []>(`SELECT count(*) AS rows FROM ${quoted}`)
        .get()?.rows ?? 0
    );
  }
}
