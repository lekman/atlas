import { describe, expect, test } from "bun:test";
import { getTableColumns, getTableName, type Table } from "drizzle-orm";
import * as tables from "./schema-github";

describe("schema-github", () => {
  const expected: [string, string, string][] = [
    ["githubCursor", "github_cursor", "inode"],
    ["githubEvents", "github_events", "key"],
    ["githubFinished", "github_finished", "repository"],
    ["githubPullRequests", "github_pull_requests", "closes"],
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
