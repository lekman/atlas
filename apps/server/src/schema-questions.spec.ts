import { describe, expect, test } from "bun:test";
import { getTableColumns, getTableName, type Table } from "drizzle-orm";
import * as tables from "./schema-questions";

describe("schema-questions", () => {
  const expected: [string, string, string][] = [
    ["questionSends", "question_sends", "receipt"],
    ["agentQuestions", "agent_questions", "sessionAddress"],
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
