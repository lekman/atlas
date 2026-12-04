import { describe, expect, test } from "bun:test";

import { Streaks } from "./streak";

// 2026-12-03 is a Thursday; 2026-11-28 and 29 are a weekend.
const days = (...list: string[]) => new Set(list);

describe("Streaks", () => {
  test("counts working days in a row ending today", () => {
    const run = days("2026-12-01", "2026-12-02", "2026-12-03");
    expect(Streaks.count(run, "2026-12-03")).toBe(3);
  });

  test("ends yesterday when nothing is done yet today", () => {
    const run = days("2026-12-01", "2026-12-02");
    expect(Streaks.count(run, "2026-12-03")).toBe(2);
  });

  test("lets a weekend neither count nor break the run", () => {
    const run = days("2026-11-27", "2026-11-28", "2026-11-30", "2026-12-01");
    expect(Streaks.count(run, "2026-12-01")).toBe(3);
    const friday = days("2026-12-03", "2026-12-04");
    expect(Streaks.count(friday, "2026-12-06")).toBe(2);
  });

  test("is 0 after a missed working day, or with nothing done", () => {
    expect(Streaks.count(days("2026-12-01"), "2026-12-03")).toBe(0);
    expect(Streaks.count(days(), "2026-12-03")).toBe(0);
  });
});
