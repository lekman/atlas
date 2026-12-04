import { describe, expect, test } from "bun:test";

import { MapStats } from "./map-stats";

const tally = { done: 2, xp: 4, ore: 5 };
const stats = {
  asOf: "2026-12-03T15:00:00.000Z",
  pilot: {
    level: 2,
    xp: 150,
    levelFloor: 100,
    levelCeiling: 283,
    today: tally,
    week: tally,
    streak: 3,
    lastDay: {
      date: "2026-12-02",
      done: 6,
      xp: 12,
      ore: 15,
      hours: 7.5,
      meetingHours: 1,
    },
    yield: { lastDay: 1.6, average30: 1.4 },
    focus: { lastDay: 0.87, average30: null },
    estimatedBefore: null,
  },
  systems: [{ clientId: "kestrel", today: tally, week: tally, streak: 3 }],
};

describe("MapStats", () => {
  test("accepts the stats the route answers", () => {
    expect(MapStats.parse(stats)).toEqual(stats);
  });

  test("refuses a level below 1 or a missing field", () => {
    const pilot = { ...stats.pilot, level: 0 };
    expect(MapStats.safeParse({ ...stats, pilot }).success).toBe(false);
    const { estimatedBefore: _, ...withoutCutover } = stats.pilot;
    expect(
      MapStats.safeParse({ ...stats, pilot: withoutCutover }).success,
    ).toBe(false);
  });

  test("strips a field it does not name at every level, so a newer server never breaks an older page", () => {
    const newer = {
      ...stats,
      season: 4,
      pilot: {
        ...stats.pilot,
        rank: "ace",
        today: { ...tally, bonus: 1 },
        lastDay: { ...stats.pilot.lastDay, travelHours: 2 },
        yield: { ...stats.pilot.yield, best: 3 },
      },
      systems: [
        { ...stats.systems[0], moons: 2, week: { ...tally, bonus: 1 } },
      ],
    };
    expect(MapStats.parse(newer)).toEqual(stats);
  });
});
