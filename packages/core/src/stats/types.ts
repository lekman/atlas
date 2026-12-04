/**
 * What the map's stats are counted from, and the points each size and
 * value gives. Types and typed constants only.
 */
import type { Effort } from "../model";

/** The task database's business values, lowest first. */
export const businessValues = [
  "negative",
  "none",
  "low",
  "medium",
  "high",
  "veryHigh",
] as const;
/** One of the task database's business values. */
export type BusinessValue = (typeof businessValues)[number];

/** Effort points (ore) for each size. An unsized task counts as `M`. */
export const orePerEffort: Readonly<Record<Effort, number>> = {
  XS: 1,
  S: 2,
  M: 3,
  L: 5,
  XL: 8,
};

/** Value points (XP) for each business value. None, negative and unset give 0. */
export const xpPerValue: Readonly<Record<BusinessValue, number>> = {
  negative: 0,
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  veryHigh: 4,
};

/** One finished task: the day it was first done, in the operator's time zone, and its size and value. */
export interface FinishedTask {
  /** `YYYY-MM-DD`. */
  day: string;
  clientId: string;
  effort: Effort | null;
  value: BusinessValue | null;
}

/** One working day from the day log, already checked. */
export interface CapacityDay {
  /** `YYYY-MM-DD`. */
  date: string;
  done: number;
  valuePoints: number;
  effortSum: number;
  hours: number;
  meetingHours: number;
}

/** Everything the map's stats are built from. */
export interface MapStatsInput {
  /** Finished tasks, at least those of the last 14 days and of any current streak. */
  finished: readonly FinishedTask[];
  /** All value points ever earned. */
  xp: number;
  /** The day log, in any order. */
  capacity: readonly CapacityDay[];
  /** Today in the operator's time zone, `YYYY-MM-DD`. */
  today: string;
  /** When the stats were made, ISO 8601. */
  asOf: string;
  /** The cutover date when estimated history was counted, otherwise null. */
  estimatedBefore: string | null;
}
