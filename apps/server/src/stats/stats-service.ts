// biome-ignore-all lint/complexity/useMathMinMax: baseline in architecture.json
import {
  CapacityLog,
  type FinishedTask,
  type MapStats,
  MapStatsBuilder,
  type MapStatsInput,
  StatCalendar,
  StatPoints,
} from "@atlas/core";

import type { AtlasDatabase } from "../database";
import { BackfillStore } from "./backfill-store";
import type { FinishedRange, FinishedRead } from "./finished-queries";
import type { StatsSettings } from "./settings";

/** How far back the task database is read for tallies and streaks. */
const windowDays = 400;

/** What the stats are counted from. */
export interface StatsServiceOptions {
  database: AtlasDatabase;
  settings: StatsSettings;
  /** The task database's finished tasks. Leave out when there is no task database. */
  finished?: (range: FinishedRange) => Promise<FinishedRead>;
  /** Only these clients count, as `ATLAS_TASKS_CLIENTS` sets. */
  clients?: readonly string[];
  /** The day log's text, or undefined when it cannot be read. */
  readCapacity: () => string | undefined;
  /** Invented stats input, for a server on the invented dataset. Replaces every other source. */
  sample?: (today: string, asOf: string) => MapStatsInput;
  now?: () => Date;
}

/** The stats `GET /api/stats` answers. */
export interface StatsService {
  /** The stats as of now. Rejects when the task database cannot be read. */
  read(): Promise<MapStats>;
}

/**
 * Counts the map's stats. Estimated history counts before the cutover and
 * the task database from it on, so no task counts twice. The day log is
 * read on each call; a missing or bad log leaves its fields null.
 */
export class StatsServices {
  /** A service over the given sources. */
  static create(options: StatsServiceOptions): StatsService {
    return { read: () => StatsServices.read(options) };
  }

  /** The stats as of `now`. */
  static async read({
    database,
    settings,
    finished,
    clients,
    readCapacity,
    sample,
    now = () => new Date(),
  }: StatsServiceOptions): Promise<MapStats> {
    const instant = now();
    const today = StatCalendar.dayIn(instant, settings.timeZone);
    const asOf = instant.toISOString();
    if (sample) return MapStatsBuilder.build(sample(today, asOf));
    const cutover = settings.backfillUntil;
    const windowStart = StatCalendar.addDays(today, -windowDays);
    const read: FinishedRead = finished
      ? await finished({
          timeZone: settings.timeZone,
          from: windowStart > cutover ? windowStart : cutover,
          cutover,
        })
      : { recent: [], values: [] };
    const counts = (clientId: string) => !clients || clients.includes(clientId);
    const backfill = BackfillStore.before(database, cutover).filter((task) =>
      counts(task.clientId),
    );
    const recent: FinishedTask[] = read.recent.filter((task) =>
      counts(task.clientId),
    );
    const xp =
      StatPoints.tally(backfill).xp +
      read.values
        .filter((row) => counts(row.clientId))
        .reduce((sum, row) => sum + row.count * StatPoints.xp(row.value), 0);
    return MapStatsBuilder.build({
      finished: [...backfill, ...recent],
      xp,
      capacity: CapacityLog.parse(readCapacity() ?? ""),
      today,
      asOf,
      estimatedBefore: backfill.length ? cutover : null,
    });
  }
}
