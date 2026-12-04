import type { MapStatsView } from "../starmap/stats";

/** Invented stats for the fixtures' systems: a level 7 pilot on a five-day streak. */
export const STORY_STATS: MapStatsView = {
  asOf: "2026-12-03T09:30:00Z",
  pilot: {
    level: 7,
    xp: 1340,
    levelFloor: 1200,
    levelCeiling: 1600,
    today: { done: 3, xp: 42, ore: 13 },
    week: { done: 14, xp: 186, ore: 61 },
    streak: 5,
    lastDay: {
      date: "2026-12-02",
      done: 6,
      xp: 80,
      ore: 24,
      hours: 7.5,
      meetingHours: 2,
    },
    yield: { lastDay: 10.67, average30: 9.2 },
    focus: { lastDay: 0.73, average30: 0.65 },
    estimatedBefore: null,
  },
  systems: [
    {
      clientId: "halcyon",
      today: { done: 2, xp: 30, ore: 8 },
      week: { done: 7, xp: 95, ore: 32 },
      streak: 3,
    },
    {
      clientId: "kestrel",
      today: { done: 0, xp: 0, ore: 0 },
      week: { done: 4, xp: 51, ore: 17 },
      streak: 0,
    },
  ],
};

/** The same pilot on a first day: no last day and no readings. */
export const STORY_STATS_NEW: MapStatsView = {
  ...STORY_STATS,
  pilot: {
    ...STORY_STATS.pilot,
    streak: 1,
    lastDay: null,
    yield: { lastDay: null, average30: null },
    focus: { lastDay: null, average30: null },
  },
};

/** The pilot with points before 1 November taken from estimated sizes. */
export const STORY_STATS_ESTIMATED: MapStatsView = {
  ...STORY_STATS,
  pilot: { ...STORY_STATS.pilot, estimatedBefore: "2026-11-01" },
};
