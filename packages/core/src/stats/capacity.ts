import { z } from "zod/v4";

import type { MapStatsLastDay, MapStatsRate } from "./map-stats";
import type { CapacityDay } from "./types";

const amount = z.number().nonnegative();

/** One line of the day log. Fields the stats do not use are allowed and ignored. */
const CapacityLine = z.object({
  date: z.iso.date(),
  done: amount,
  valuePoints: amount,
  effortSum: amount,
  hours: amount,
  meetingHours: amount.optional(),
});

/** What the day log gives the pilot card. */
export interface CapacitySummary {
  lastDay: MapStatsLastDay | null;
  yield: MapStatsRate;
  focus: MapStatsRate;
}

/** The days averaged over. */
const window = 30;

/**
 * The day log (`capacity.jsonl`): one JSON line for each working day. A
 * line that is not JSON or lacks a field is skipped, so one bad line never
 * hides the rest. A later line for the same date replaces an earlier one.
 */
export class CapacityLog {
  /** The good lines of the log's text, oldest first. */
  static parse(text: string): CapacityDay[] {
    const byDate = new Map<string, CapacityDay>();
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      let body: unknown;
      try {
        body = JSON.parse(line);
      } catch {
        continue;
      }
      const read = CapacityLine.safeParse(body);
      if (!read.success) continue;
      byDate.set(read.data.date, {
        ...read.data,
        meetingHours: read.data.meetingHours ?? 0,
      });
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }

  /** Value points per hour, or null without hours. */
  static yieldOf(day: CapacityDay): number | null {
    return day.hours > 0 ? day.valuePoints / day.hours : null;
  }

  /** The share of hours outside meetings, 0 to 1, or null without hours. */
  static focusOf(day: CapacityDay): number | null {
    if (day.hours <= 0) return null;
    return Math.min(1, Math.max(0, 1 - day.meetingHours / day.hours));
  }

  /** The last day, and each rate on it and as a mean over the last 30 days with hours. */
  static summary(days: readonly CapacityDay[]): CapacitySummary {
    const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
    const last = sorted.at(-1);
    const recent = sorted.filter((day) => day.hours > 0).slice(-window);
    const mean = (rate: (day: CapacityDay) => number | null) =>
      recent.length
        ? recent.reduce((sum, day) => sum + (rate(day) ?? 0), 0) / recent.length
        : null;
    return {
      lastDay: last
        ? {
            date: last.date,
            done: Math.round(last.done),
            xp: Math.round(last.valuePoints),
            ore: Math.round(last.effortSum),
            hours: last.hours,
            meetingHours: last.meetingHours,
          }
        : null,
      yield: {
        lastDay: last ? CapacityLog.yieldOf(last) : null,
        average30: mean(CapacityLog.yieldOf),
      },
      focus: {
        lastDay: last ? CapacityLog.focusOf(last) : null,
        average30: mean(CapacityLog.focusOf),
      },
    };
  }
}
