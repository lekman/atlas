import { describe, expect, it } from "bun:test";

import { type MapStatsView, StatsWords } from "./stats";

const tally = { done: 0, xp: 0, ore: 0 };
const pilot: MapStatsView["pilot"] = {
  level: 7,
  xp: 340,
  levelFloor: 300,
  levelCeiling: 400,
  today: tally,
  week: tally,
  streak: 0,
  lastDay: null,
  yield: { lastDay: null, average30: null },
  focus: { lastDay: null, average30: null },
  estimatedBefore: null,
};

describe("StatsWords", () => {
  it("measures how far through the level the XP is, held between 0 and 1", () => {
    expect(StatsWords.levelShare(pilot)).toBeCloseTo(0.4);
    expect(StatsWords.levelShare({ ...pilot, xp: 250 })).toBe(0);
    expect(StatsWords.levelShare({ ...pilot, xp: 900 })).toBe(1);
    expect(StatsWords.levelShare({ ...pilot, levelCeiling: 300 })).toBe(1);
  });

  it("writes percentages and XP per hour, or says there is no reading", () => {
    expect(StatsWords.percent(0.724)).toBe("72%");
    expect(StatsWords.percent(null)).toBe("No reading");
    expect(StatsWords.focus(0.73)).toBe("73% outside meetings");
    expect(StatsWords.focus(null)).toBe("No reading");
    expect(StatsWords.perHour(10.66)).toBe("10.7 XP per hour");
    expect(StatsWords.perHour(null)).toBe("No reading");
  });

  it("counts tasks, hours and days in plain words", () => {
    expect(StatsWords.done(1)).toBe("1 task done");
    expect(StatsWords.done(1240)).toBe("1,240 tasks done");
    expect(StatsWords.hours(7.46)).toBe("7.5 hours");
    expect(StatsWords.hours(1)).toBe("1 hour");
    expect(StatsWords.streak(0)).toBeNull();
    expect(StatsWords.streak(1)).toBe("1 day");
    expect(StatsWords.streak(5)).toBe("5 days");
  });

  it("names a day short, and keeps text that is not a date", () => {
    expect(StatsWords.day("2026-12-02")).toBe("Wed 2 Dec");
    expect(StatsWords.day("yesterday")).toBe("yesterday");
  });

  it("notes when the points before a day are estimated", () => {
    expect(StatsWords.estimated("2026-11-01")).toBe(
      "Before 1 Nov the points are estimated",
    );
    expect(StatsWords.estimated(null)).toBeNull();
  });

  it("finds one system's stats by client id", () => {
    const system = { clientId: "c1", today: tally, week: tally, streak: 2 };
    const stats = { asOf: "", pilot, systems: [system] };
    expect(StatsWords.system(stats, "c1")).toBe(system);
    expect(StatsWords.system(stats, "c2")).toBeNull();
    expect(StatsWords.system(stats, null)).toBeNull();
  });
});
