import { StatCalendar } from "./calendar";
import { CapacityLog } from "./capacity";
import { PilotLevel } from "./level";
import type { MapStats, MapStatsSystem, MapStatsTally } from "./map-stats";
import { StatPoints } from "./points";
import { Streaks } from "./streak";
import type { FinishedTask, MapStatsInput } from "./types";

/** How far back a task done keeps its client in `systems`, today included. */
const recentDays = 14;

/** Today's and this week's tallies, and the streak, of a set of tasks. */
interface Span {
  today: MapStatsTally;
  week: MapStatsTally;
  streak: number;
}

/** Builds the map's stats from finished tasks, an XP total and the day log. */
export class MapStatsBuilder {
  /** The stats `GET /api/stats` answers. */
  static build(input: MapStatsInput): MapStats {
    const span = MapStatsBuilder.span(input.finished, input.today);
    const level = PilotLevel.of(input.xp);
    return {
      asOf: input.asOf,
      pilot: {
        level: level.level,
        xp: input.xp,
        levelFloor: level.floor,
        levelCeiling: level.ceiling,
        ...span,
        ...CapacityLog.summary(input.capacity),
        estimatedBefore: input.estimatedBefore,
      },
      systems: MapStatsBuilder.systems(input.finished, input.today),
    };
  }

  /** Tallies for today and the week so far, and the streak ending today. */
  static span(tasks: readonly FinishedTask[], today: string): Span {
    const monday = StatCalendar.weekStart(today);
    return {
      today: StatPoints.tally(tasks.filter((task) => task.day === today)),
      week: StatPoints.tally(
        tasks.filter((task) => task.day >= monday && task.day <= today),
      ),
      streak: Streaks.count(new Set(tasks.map((task) => task.day)), today),
    };
  }

  /**
   * Each client with a task done in the last 14 days or a streak above 0,
   * the most XP this week first, then by id.
   */
  static systems(
    tasks: readonly FinishedTask[],
    today: string,
  ): MapStatsSystem[] {
    const since = StatCalendar.addDays(today, 1 - recentDays);
    const byClient = new Map<string, FinishedTask[]>();
    for (const task of tasks)
      byClient.set(task.clientId, [
        ...(byClient.get(task.clientId) ?? []),
        task,
      ]);
    const systems: MapStatsSystem[] = [];
    for (const [clientId, own] of byClient) {
      const span = MapStatsBuilder.span(own, today);
      const recent = own.some((task) => task.day >= since && task.day <= today);
      if (recent || span.streak > 0) systems.push({ clientId, ...span });
    }
    return systems.sort(
      (a, b) => b.week.xp - a.week.xp || a.clientId.localeCompare(b.clientId),
    );
  }
}
