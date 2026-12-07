import type { CommanderDay, MapStatsInput } from "@atlas/core";

import type { Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";
import { DayStartup } from "../day";
import { StatsStartup } from "../stats";

/** The routes that report on the work: the map's stats and the day report's day. */
export interface ReportRoutes {
  /** The answer for `GET /api/stats` or `GET /api/day`, or `undefined` for any other request. */
  handle(
    request: Request,
    socketAddress?: string,
  ): Promise<Response | undefined>;
}

/** The invented data each report uses on the invented dataset. */
export interface ReportSamples {
  /** The stats' input for a day. */
  stats: (today: string, asOf: string) => MapStatsInput;
  /** The day report's day for a date. */
  day: (date: string) => CommanderDay;
}

/** Wires the report routes, each invented on the invented dataset. */
export class ReportStartup {
  /** The stats route, then the day route. */
  static routes(
    configuration: Configuration,
    database: AtlasDatabase,
    samples: ReportSamples,
    environment: Record<string, string | undefined> = process.env,
  ): ReportRoutes {
    const stats = StatsStartup.route({
      configuration,
      database,
      environment,
      sample: samples.stats,
    });
    const day = DayStartup.route({
      configuration,
      database,
      environment,
      sample: samples.day,
    });
    return {
      async handle(request, socketAddress) {
        return (
          (await stats.handle(request, socketAddress)) ??
          (await day.handle(request, socketAddress))
        );
      },
    };
  }
}
