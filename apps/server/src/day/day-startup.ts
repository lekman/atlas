import type { CommanderDay } from "@atlas/core";

import type { Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";
import { StatsSettingsReader } from "../stats/settings";
import { DayReaders } from "./day-reader";
import { DayRoutes, type DayRoute } from "./day-route";
import { DaySettingsReader } from "./day-settings";

/** What the server gives the day report when it starts. */
export interface DayStartupOptions {
  configuration: Configuration;
  database: AtlasDatabase;
  /** An invented day, used when the server runs on the invented dataset without a task database. */
  sample?: (date: string) => CommanderDay;
  environment?: Record<string, string | undefined>;
}

/** Wires `GET /api/day` from the server's configuration. */
export class DayStartup {
  /** The route, reading Commander's day files, or the invented day on the invented dataset. */
  static route({
    configuration,
    database,
    sample,
    environment = process.env,
  }: DayStartupOptions): DayRoute {
    const { timeZone } = StatsSettingsReader.read(environment);
    const invented =
      !configuration.tasks && configuration.seed.kind === "fixtures";
    const reader = DayReaders.create(DaySettingsReader.read(environment));
    return DayRoutes.create({
      database,
      timeZone,
      requireTokens: configuration.requireTokens,
      read:
        invented && sample
          ? async (date) => sample(date)
          : (date) => reader.read(date),
    });
  }
}
