import { describe, expect, test } from "bun:test";

import { MapStatsBuilder } from "./build";
import { MapStats } from "./map-stats";
import type { FinishedTask, MapStatsInput } from "./types";

// 2026-12-03 is a Thursday. Every client and figure is invented.
const task = (
  day: string,
  clientId: string,
  value: FinishedTask["value"] = "medium",
): FinishedTask => ({ day, clientId, effort: "S", value });

const input: MapStatsInput = {
  finished: [
    task("2026-12-03", "kestrel", "high"),
    task("2026-12-02", "kestrel"),
    task("2026-12-01", "halcyon"),
    task("2026-11-27", "kestrel"),
    task("2026-11-02", "meridian"),
  ],
  xp: 290,
  capacity: [],
  today: "2026-12-03",
  asOf: "2026-12-03T15:00:00.000Z",
  estimatedBefore: "2026-11-01",
};

describe("MapStatsBuilder", () => {
  test("builds the pilot card: level, today, this week and the streak", () => {
    const stats = MapStatsBuilder.build(input);
    expect(MapStats.parse(stats)).toEqual(stats);
    expect(stats.pilot).toMatchObject({
      level: 3,
      xp: 290,
      levelFloor: 283,
      levelCeiling: 520,
      today: { done: 1, xp: 3, ore: 2 },
      week: { done: 3, xp: 7, ore: 6 },
      streak: 3,
      lastDay: null,
      estimatedBefore: "2026-11-01",
    });
  });

  test("lists clients with work in the last 14 days or a streak, the most XP this week first", () => {
    const { systems } = MapStatsBuilder.build(input);
    expect(systems.map((system) => system.clientId)).toEqual([
      "kestrel",
      "halcyon",
    ]);
    expect(systems[0]).toEqual({
      clientId: "kestrel",
      today: { done: 1, xp: 3, ore: 2 },
      week: { done: 2, xp: 5, ore: 4 },
      streak: 2,
    });
    expect(systems[1]?.streak).toBe(0);
  });

  test("leaves tasks after today out of today and the week", () => {
    const span = MapStatsBuilder.span(
      [task("2026-12-04", "kestrel")],
      "2026-12-03",
    );
    expect(span.week.done).toBe(0);
  });
});
