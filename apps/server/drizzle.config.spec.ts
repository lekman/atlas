import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";

import configuration from "./drizzle.config";

describe("drizzle.config", () => {
  test("reads every file that declares a table, and each one exists", () => {
    const schema = [configuration.schema ?? []].flat();
    expect(schema).toEqual([
      "./src/schema.ts",
      "./src/question-relay.ts",
      "./src/ship-names.ts",
      "./src/stats/backfill-store.ts",
    ]);
    for (const path of schema)
      expect(existsSync(join(import.meta.dir, path))).toBe(true);
  });
});
