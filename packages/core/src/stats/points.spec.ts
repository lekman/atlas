import { describe, expect, test } from "bun:test";

import { StatPoints } from "./points";

describe("StatPoints", () => {
  test("gives effort points by size, and counts an unsized task as M", () => {
    expect(StatPoints.ore("XS")).toBe(1);
    expect(StatPoints.ore("XL")).toBe(8);
    expect(StatPoints.ore(null)).toBe(3);
  });

  test("gives value points by business value, and none for none, negative or unset", () => {
    expect(StatPoints.xp("low")).toBe(1);
    expect(StatPoints.xp("veryHigh")).toBe(4);
    expect(StatPoints.xp("none")).toBe(0);
    expect(StatPoints.xp("negative")).toBe(0);
    expect(StatPoints.xp(null)).toBe(0);
  });

  test("tallies tasks, their XP and their ore", () => {
    expect(
      StatPoints.tally([
        { day: "2026-12-03", clientId: "kestrel", effort: "L", value: "high" },
        { day: "2026-12-03", clientId: "halcyon", effort: null, value: null },
      ]),
    ).toEqual({ done: 2, xp: 3, ore: 8 });
    expect(StatPoints.tally([])).toEqual({ done: 0, xp: 0, ore: 0 });
  });
});
