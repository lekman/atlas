// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * Invented stats for the Star Map's cards: finished tasks and a day log
 * for the sample clients, counted back from any day. Stories use
 * `sampleMapStats`; the server without a task database counts from
 * `SampleStats.input`, so `task server` shows cards that move with the date.
 */
import {
  type BusinessValue,
  type CapacityDay,
  efforts,
  type FinishedTask,
  type MapStats,
  MapStatsBuilder,
  type MapStatsInput,
  StatCalendar,
  StatPoints,
} from "@atlas/core";

import { sampleToday } from "./day-plan";

const values: readonly BusinessValue[] = ["medium", "low", "high", "none"];
/** The clients that finish work, and on which of every four working days each does. */
const rhythm: readonly { clientId: string; days: readonly number[] }[] = [
  { clientId: "kestrel", days: [0, 1, 2, 3] },
  { clientId: "halcyon", days: [0, 2] },
  { clientId: "larchwood", days: [1, 3] },
];
/** How many working days back the invented history reaches. */
const historyDays = 40;
/** XP earned before the invented history, so the pilot has a few levels. */
const earlierXp = 1200;
/** The invented cutover: counts before it are estimates. */
const sampleCutover = "2026-09-01";

/** Invented finished tasks and day log, counted back from a given day. */
export class SampleStats {
  /** Tasks finished on the working days before `today`, and two on `today` itself. */
  static finished(today: string): FinishedTask[] {
    const tasks: FinishedTask[] = [];
    let day = StatCalendar.previousWorkingDay(today);
    for (let index = 0; index < historyDays; index += 1) {
      for (const { clientId, days } of rhythm)
        if (days.includes(index % 4))
          for (let n = 0; n <= (index + clientId.length) % 3; n += 1)
            tasks.push(SampleStats.task(day, clientId, index + n));
      day = StatCalendar.previousWorkingDay(day);
    }
    if (StatCalendar.isWorkingDay(today))
      tasks.push(
        SampleStats.task(today, "kestrel", 2),
        SampleStats.task(today, "halcyon", 3),
      );
    return tasks;
  }

  /** One invented task, its size and value picked by `seed`. */
  static task(day: string, clientId: string, seed: number): FinishedTask {
    return {
      day,
      clientId,
      effort: seed % 5 === 4 ? null : efforts[seed % efforts.length]!,
      value: values[seed % values.length]!,
    };
  }

  /** A day log line for each working day before `today` with tasks done. */
  static capacity(
    tasks: readonly FinishedTask[],
    today: string,
  ): CapacityDay[] {
    const days = [...new Set(tasks.map((task) => task.day))].filter(
      (day) => day < today,
    );
    return days.sort().map((date, index) => {
      const tally = StatPoints.tally(tasks.filter((task) => task.day === date));
      return {
        date,
        done: tally.done,
        valuePoints: tally.xp,
        effortSum: tally.ore,
        hours: 6 + (index % 4),
        meetingHours: index % 3,
      };
    });
  }

  /** Everything the stats are built from, as of `asOf`. */
  static input(today: string, asOf: string): MapStatsInput {
    const finished = SampleStats.finished(today);
    return {
      finished,
      xp: earlierXp + StatPoints.tally(finished).xp,
      capacity: SampleStats.capacity(finished, today),
      today,
      asOf,
      estimatedBefore: sampleCutover,
    };
  }
}

/** The invented stats on the fixtures' day, for stories. */
export const sampleMapStats: MapStats = MapStatsBuilder.build(
  SampleStats.input(sampleToday, `${sampleToday}T15:00:00.000Z`),
);
