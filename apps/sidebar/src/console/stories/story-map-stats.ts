/**
 * The map tool answering with stats, for the Map's stories: invented
 * figures for the fixtures' systems, and the same answer in a shape the
 * cards do not know, as a server in another version might send.
 */
import { sampleDataset } from "@atlas/fixtures";
import type { ToolHandler } from "@atlas/runtime";
import type { MapStatsView } from "@atlas/starmap-ui";

import { STORY_NOW } from "./story-runtime";

/** A level 3 pilot on a two-day streak, with one Kestrel Freight task done today. */
export const storyMapStats: MapStatsView = {
  asOf: STORY_NOW.toISOString(),
  pilot: {
    level: 3,
    xp: 340,
    levelFloor: 300,
    levelCeiling: 500,
    today: { done: 1, xp: 14, ore: 5 },
    week: { done: 1, xp: 14, ore: 5 },
    streak: 2,
    lastDay: {
      date: "2026-10-16",
      done: 3,
      xp: 38,
      ore: 12,
      hours: 6,
      meetingHours: 1,
    },
    yield: { lastDay: 6.33, average30: 7.1 },
    focus: { lastDay: 0.83, average30: 0.71 },
    estimatedBefore: null,
  },
  systems: [
    {
      clientId: "kestrel",
      today: { done: 1, xp: 14, ore: 5 },
      week: { done: 1, xp: 14, ore: 5 },
      streak: 2,
    },
  ],
};

/** The map tool's answer with `stats` as given, on the sample dataset or another. */
export function mapAnswering(
  stats: unknown,
  dataset: typeof sampleDataset = sampleDataset,
): Record<string, ToolHandler> {
  return {
    "host:dashboard/atlas_map": () => ({
      structuredContent: {
        dataset,
        fetchedAt: STORY_NOW.toISOString(),
        systems: {
          kestrel: "kestrel",
          halcyon: "halcyon",
          meridian: "meridian",
        },
        stats,
      },
    }),
  };
}
