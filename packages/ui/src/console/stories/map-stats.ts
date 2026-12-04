/** Invented stats for the Map's stories, for the fixtures' systems. */
import type { MapStatsView } from "@atlas/starmap-ui";

/** A level 5 pilot on a four-day streak, with Kestrel Freight and Halcyon Labs busy today. */
export const storyMapStats: MapStatsView = {
  asOf: "2026-10-19T09:30:00Z",
  pilot: {
    level: 5,
    xp: 870,
    levelFloor: 800,
    levelCeiling: 1100,
    today: { done: 2, xp: 28, ore: 9 },
    week: { done: 2, xp: 28, ore: 9 },
    streak: 4,
    lastDay: {
      date: "2026-10-16",
      done: 5,
      xp: 64,
      ore: 21,
      hours: 7,
      meetingHours: 2.5,
    },
    yield: { lastDay: 9.14, average30: 8.3 },
    focus: { lastDay: 0.64, average30: 0.7 },
    estimatedBefore: null,
  },
  systems: [
    {
      clientId: "kestrel",
      today: { done: 1, xp: 16, ore: 5 },
      week: { done: 1, xp: 16, ore: 5 },
      streak: 4,
    },
    {
      clientId: "halcyon",
      today: { done: 1, xp: 12, ore: 4 },
      week: { done: 1, xp: 12, ore: 4 },
      streak: 2,
    },
  ],
};
