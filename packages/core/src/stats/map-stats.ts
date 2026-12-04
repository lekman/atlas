/**
 * The stats cards on the Star Map, as `GET /api/stats` serves them. They
 * follow a mining game: a finished task is ore, its value points are XP,
 * and the operator is a pilot who levels up. No money is counted here.
 */
import { z } from "zod/v4";

const count = z.number().int().nonnegative();
const day = z.iso.date();

/** What a span of days yielded: tasks done, their value points, their effort points. */
export const MapStatsTally = z
  .object({ done: count, xp: count, ore: count })
  .strict();
/** What a span of days yielded; see `MapStatsTally`. */
export type MapStatsTally = z.infer<typeof MapStatsTally>;

/** The last working day in the day log. */
export const MapStatsLastDay = z
  .object({
    date: day,
    done: count,
    xp: count,
    ore: count,
    hours: z.number().nonnegative(),
    meetingHours: z.number().nonnegative(),
  })
  .strict();
/** The last working day in the day log; see `MapStatsLastDay`. */
export type MapStatsLastDay = z.infer<typeof MapStatsLastDay>;

/** A rate on the last day and its mean over the last 30 days that had hours. Null when unknown. */
export const MapStatsRate = z
  .object({
    lastDay: z.number().nonnegative().nullable(),
    average30: z.number().nonnegative().nullable(),
  })
  .strict();
/** A rate on the last day and over 30 days; see `MapStatsRate`. */
export type MapStatsRate = z.infer<typeof MapStatsRate>;

/** The operator as a pilot: level, XP, tallies, streak and the day log's rates. */
export const MapStatsPilot = z
  .object({
    level: z.number().int().min(1),
    /** All value points ever earned. */
    xp: count,
    /** The XP at which the current level started. */
    levelFloor: count,
    /** The XP the next level needs. */
    levelCeiling: count,
    today: MapStatsTally,
    week: MapStatsTally,
    /** Working days in a row with at least one task done. */
    streak: count,
    lastDay: MapStatsLastDay.nullable(),
    /** Value points per hour. */
    yield: MapStatsRate,
    /** The share of hours outside meetings, 0 to 1. */
    focus: MapStatsRate,
    /**
     * The cutover date when estimated history from before it was counted,
     * otherwise null. Counts before this date are estimates.
     */
    estimatedBefore: day.nullable(),
  })
  .strict();
/** The operator as a pilot; see `MapStatsPilot`. */
export type MapStatsPilot = z.infer<typeof MapStatsPilot>;

/** One client as a star system: its tallies and its own streak. */
export const MapStatsSystem = z
  .object({
    clientId: z.string().min(1),
    today: MapStatsTally,
    week: MapStatsTally,
    streak: count,
  })
  .strict();
/** One client as a star system; see `MapStatsSystem`. */
export type MapStatsSystem = z.infer<typeof MapStatsSystem>;

/**
 * What `GET /api/stats` answers. `systems` holds every client with a task
 * done in the last 14 days or a streak above 0.
 */
export const MapStats = z
  .object({
    asOf: z.iso.datetime({ offset: true }),
    pilot: MapStatsPilot,
    systems: z.array(MapStatsSystem),
  })
  .strict();
/** What `GET /api/stats` answers; see `MapStats`. */
export type MapStats = z.infer<typeof MapStats>;
