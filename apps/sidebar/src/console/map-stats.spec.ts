import { describe, expect, it } from "bun:test";

import { MapStatsReader } from "./map-stats";

/** Invented stats for the fixtures' systems. */
const stats = {
  asOf: "2026-10-19T09:30:00Z",
  pilot: {
    level: 4,
    xp: 620,
    levelFloor: 500,
    levelCeiling: 800,
    today: { done: 2, xp: 24, ore: 8 },
    week: { done: 9, xp: 110, ore: 36 },
    streak: 3,
    lastDay: {
      date: "2026-10-16",
      done: 4,
      xp: 52,
      ore: 15,
      hours: 6.5,
      meetingHours: 1.5,
    },
    yield: { lastDay: 8, average30: 7.4 },
    focus: { lastDay: 0.77, average30: null },
    estimatedBefore: null,
  },
  systems: [
    {
      clientId: "kestrel",
      today: { done: 1, xp: 12, ore: 5 },
      week: { done: 5, xp: 60, ore: 20 },
      streak: 2,
    },
  ],
};

describe("MapStatsReader", () => {
  it("takes stats with every field the cards draw", () => {
    expect(MapStatsReader.read(stats)).toBe(stats);
  });

  it("takes a first day: no last day, no readings, points estimated before a date", () => {
    const first = {
      ...stats,
      pilot: {
        ...stats.pilot,
        lastDay: null,
        yield: { lastDay: null, average30: null },
        estimatedBefore: "2026-10-01",
      },
      systems: [],
    };
    expect(MapStatsReader.read(first)).toBe(first);
  });

  it("lets through fields the cards do not read, as a newer server may send", () => {
    const newer = { ...stats, season: 2, pilot: { ...stats.pilot, rank: "A" } };
    expect(MapStatsReader.read(newer)).toBe(newer);
  });

  it("gives null when there are no stats, as an older server sends", () => {
    for (const value of [undefined, null, "stats", 7, []])
      expect(MapStatsReader.read(value)).toBeNull();
  });

  it("gives null when a field the cards read is missing", () => {
    const { pilot: _pilot, ...noPilot } = stats;
    const { week: _week, ...noWeek } = stats.pilot;
    expect(MapStatsReader.read(noPilot)).toBeNull();
    expect(MapStatsReader.read({ ...stats, pilot: noWeek })).toBeNull();
    expect(MapStatsReader.read({ ...stats, systems: undefined })).toBeNull();
    expect(MapStatsReader.read({ ...stats, asOf: undefined })).toBeNull();
  });

  it("gives null when a number is text, not a number, or not finite", () => {
    const pilot = (change: object) => ({
      ...stats,
      pilot: { ...stats.pilot, ...change },
    });
    expect(MapStatsReader.read(pilot({ level: "4" }))).toBeNull();
    expect(MapStatsReader.read(pilot({ xp: Number.NaN }))).toBeNull();
    expect(
      MapStatsReader.read(pilot({ today: { done: 2, xp: 24, ore: null } })),
    ).toBeNull();
    expect(
      MapStatsReader.read(pilot({ focus: { lastDay: "77%", average30: 0.6 } })),
    ).toBeNull();
    expect(
      MapStatsReader.read(pilot({ lastDay: { date: "2026-10-16" } })),
    ).toBeNull();
    expect(MapStatsReader.read(pilot({ estimatedBefore: 5 }))).toBeNull();
  });

  it("gives null when one system is in a shape the cards do not know", () => {
    const systems = [...stats.systems, { clientId: "halcyon", streak: 1 }];
    expect(MapStatsReader.read({ ...stats, systems })).toBeNull();
  });
});
