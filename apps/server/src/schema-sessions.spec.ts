import { describe, expect, test } from "bun:test";
import { getTableColumns, getTableName, type Table } from "drizzle-orm";
import * as tables from "./schema-sessions";

describe("schema-sessions", () => {
  const expected: [string, string, string][] = [
    ["sessionAgents", "session_agents", "lastState"],
    ["idleWithWork", "idle_with_work", "nudgedAt"],
  ];

  test.each(expected)(
    "%s is the table %s with a %s column",
    (key, sqlName, column) => {
      const table = (tables as unknown as Record<string, Table>)[key] as Table;
      expect(getTableName(table)).toBe(sqlName);
      expect(Object.keys(getTableColumns(table))).toContain(column);
    },
  );
});
