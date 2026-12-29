import { describe, expect, test } from "bun:test";
import { getTableColumns, getTableName, type Table } from "drizzle-orm";
import * as tables from "./schema-dataset";

describe("schema-dataset", () => {
  const expected: [string, string, string][] = [
    ["clients", "clients", "name"],
    ["accounts", "accounts", "runtime"],
    ["agentGroups", "agent_groups", "clientId"],
    ["agents", "agents", "groupId"],
    ["requirements", "requirements", "state"],
    ["workstreams", "workstreams", "title"],
    ["items", "items", "requirementId"],
    ["questions", "questions", "asks"],
    ["decisions", "decisions", "fromQuestion"],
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
