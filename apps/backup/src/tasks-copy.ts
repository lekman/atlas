import type { Commands, RowCounts, TasksDatabase } from "./types";

/** One line per table, its name and its rows, for every table that is not Postgres's own. */
const COUNT_ROWS = `select table_schema || '.' || table_name || ' ' ||
  (xpath('/row/rows/text()', query_to_xml(format('select count(*) as rows from %I.%I', table_schema, table_name), false, true, '')))[1]::text
  from information_schema.tables
  where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')
  order by 1`;

/** Copies the task database, and restores a copy, with the Postgres tools in its container. */
export class TasksCopy {
  constructor(
    private readonly commands: Commands,
    private readonly docker: string,
  ) {}

  /** Writes a dump in Postgres's custom format, which is consistent as of one moment. */
  async take(source: TasksDatabase, target: string): Promise<void> {
    const { container, user, database } = source;
    await this.commands.run(
      [this.docker, "exec", container, "pg_dump", "-U", user, "-Fc", database],
      { outputFile: target },
    );
  }

  /** The rows in each table now. */
  async count(source: TasksDatabase): Promise<RowCounts> {
    const { container, user, database } = source;
    const output = await this.commands.run([
      ...[this.docker, "exec", container],
      ...["psql", "-U", user, "-d", database, "-Atc", COUNT_ROWS],
    ]);
    return TasksCopy.parse(output);
  }

  /** The image the source runs, so a restore uses the same Postgres version. */
  async image(source: TasksDatabase): Promise<string> {
    const output = await this.commands.run([
      ...[this.docker, "inspect", "--format", "{{.Config.Image}}"],
      source.container,
    ]);
    return output.trim();
  }

  /** Reads `schema.table rows` lines. Throws when there are none. */
  static parse(output: string): RowCounts {
    const counts: RowCounts = {};
    for (const line of output.split("\n")) {
      const match = /^(.+) (\d+)$/.exec(line.trim());
      if (match?.[1]) counts[match[1]] = Number(match[2]);
    }
    if (Object.keys(counts).length === 0)
      throw new Error("the task database has no tables");
    return counts;
  }
}
