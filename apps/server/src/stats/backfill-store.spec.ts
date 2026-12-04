import { describe, expect, test } from "bun:test";

import { openDatabase } from "../database";
import { BackfillStore, statsBackfill } from "./backfill-store";

// Invented rows for invented clients.
const row = (date: string, clientId = "kestrel") => ({
  date,
  clientId,
  effort: "S" as const,
  businessValue: "medium" as const,
  estimated: 1,
});

describe("BackfillStore", () => {
  test("reads the rows before the cutover as finished tasks", () => {
    const database = openDatabase(":memory:");
    BackfillStore.replace(database, [
      row("2026-10-30"),
      row("2026-11-01", "halcyon"),
    ]);
    expect(BackfillStore.before(database, "2026-11-01")).toEqual([
      { day: "2026-10-30", clientId: "kestrel", effort: "S", value: "medium" },
    ]);
  });

  test("replaces every row, in batches, and leaves none behind", () => {
    const database = openDatabase(":memory:");
    BackfillStore.replace(database, [row("2026-01-02")]);
    const many = Array.from({ length: 1201 }, () => row("2026-02-03"));
    BackfillStore.replace(database, many);
    expect(BackfillStore.count(database)).toBe(1201);
    BackfillStore.replace(database, []);
    expect(BackfillStore.count(database)).toBe(0);
  });

  test("reads a size or value it does not know as unset", () => {
    const database = openDatabase(":memory:");
    database
      .insert(statsBackfill)
      .values({
        date: "2026-10-01",
        clientId: "larchwood",
        effort: "XXL" as never,
        businessValue: "huge" as never,
        estimated: 1,
      })
      .run();
    expect(BackfillStore.before(database, "2026-11-01")[0]).toMatchObject({
      effort: null,
      value: null,
    });
  });
});
