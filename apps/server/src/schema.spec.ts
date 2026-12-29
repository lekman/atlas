import { describe, expect, test } from "bun:test";
import { getTableName, is } from "drizzle-orm";
import { SQLiteTable } from "drizzle-orm/sqlite-core";
import * as schema from "./schema";

describe("schema", () => {
  test("re-exports every table once each, by their SQL name", () => {
    const names = Object.values(schema)
      .filter((value) => is(value, SQLiteTable))
      .map((table) => getTableName(table));
    expect(names).toHaveLength(24);
    expect(new Set(names).size).toBe(24);
    expect(names).toContain("agent_questions");
    expect(names).toContain("github_events");
  });
});
