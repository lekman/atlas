import { readFileSync } from "node:fs";

import { SQL } from "bun";

import type { MapStatsInput } from "@atlas/core";

import type {
  Configuration,
  TaskDatabaseConfiguration,
} from "../configuration";
import type { AtlasDatabase } from "../database";
import {
  connectionTimeoutSeconds,
  passwordFromCommand,
} from "../task-database";
import {
  FinishedQueries,
  type FinishedRange,
  type FinishedRead,
} from "./finished-queries";
import { StatsSettingsReader } from "./settings";
import { StatsRoutes, type StatsRoute } from "./stats-route";
import { StatsServices } from "./stats-service";

/** What the server gives the stats when it starts. */
export interface StatsStartupOptions {
  configuration: Configuration;
  database: AtlasDatabase;
  /** Invented stats input, used when the server runs on the invented dataset without a task database. */
  sample?: (today: string, asOf: string) => MapStatsInput;
  environment?: Record<string, string | undefined>;
}

/** Wires `GET /api/stats` from the server's configuration. */
export class StatsStartup {
  /** The route, counting from the task database when one is configured. */
  static route({
    configuration,
    database,
    sample,
    environment = process.env,
  }: StatsStartupOptions): StatsRoute {
    const settings = StatsSettingsReader.read(environment);
    const tasks = configuration.tasks;
    const invented = !tasks && configuration.seed.kind === "fixtures";
    const service = StatsServices.create({
      database,
      settings,
      readCapacity: () => StatsStartup.readText(settings.capacityFile),
      ...(tasks ? { finished: StatsStartup.postgres(tasks) } : {}),
      ...(tasks?.clients ? { clients: tasks.clients } : {}),
      ...(invented && sample ? { sample } : {}),
    });
    return StatsRoutes.create({
      database,
      service,
      requireTokens: configuration.requireTokens,
    });
  }

  /**
   * Reads finished tasks over a connection of its own, opened on the first
   * read and closed when idle, so the stats never wait on the poll's reads.
   */
  static postgres(
    tasks: TaskDatabaseConfiguration,
  ): (range: FinishedRange) => Promise<FinishedRead> {
    let sql: SQL | undefined;
    return async (range) => {
      if (!sql) {
        const password = tasks.passwordCommand
          ? await passwordFromCommand(tasks.passwordCommand)()
          : "";
        sql = new SQL({
          adapter: "postgres",
          hostname: tasks.hostname,
          port: tasks.port,
          database: tasks.database,
          username: tasks.username,
          password,
          max: 1,
          idleTimeout: 10,
          connectionTimeout: connectionTimeoutSeconds,
        });
      }
      return FinishedQueries.read(sql, range);
    };
  }

  /**
   * A file's text, or undefined when it cannot be read. A file that is there
   * but cannot be read logs why, and the stats show without it.
   */
  static readText(path: string): string | undefined {
    try {
      return readFileSync(path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT")
        console.warn(`stats: cannot read the capacity file ${path}`, error);
      return undefined;
    }
  }
}
