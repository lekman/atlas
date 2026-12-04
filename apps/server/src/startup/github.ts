import type { Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";
import { createDispatcher, type Dispatcher } from "../dispatcher";
import {
  commanderWaker,
  githubCommandLineMerger,
  tasksApi,
} from "../dispatcher-connections";
import { createGithubReader, type GithubReader } from "../github-reader";
import { passwordFromCommand } from "../task-database";

/** The dispatcher on GitHub signals, and the reader of gh-events' files. */
export interface GithubParts {
  dispatcher?: Dispatcher;
  github?: GithubReader;
}

/** Wires GitHub state and the dispatcher that acts on it, when configured. */
export class GithubStartup {
  /** Both parts when gh-events' folder is set; neither otherwise. */
  static create(
    configuration: Configuration,
    database: AtlasDatabase,
  ): GithubParts {
    const directory = configuration.githubStateDirectory;
    if (!directory) return {};
    const dispatcher = GithubStartup.dispatcher(configuration, database);
    return {
      ...(dispatcher ? { dispatcher } : {}),
      github: createGithubReader({
        directory,
        database,
        ...(dispatcher ? { dispatcher } : {}),
        sweepOpenAlerts: configuration.dispatcher?.sweepOpenAlerts ?? false,
      }),
    };
  }

  /**
   * The dispatcher, unless it is off. Tokens are read by their commands
   * when a call needs them, never at start and never logged.
   */
  static dispatcher(
    configuration: Configuration,
    database: AtlasDatabase,
  ): Dispatcher | undefined {
    const settings = configuration.dispatcher;
    if (!settings) return undefined;
    return createDispatcher({
      database,
      settings: settings.settings,
      by: settings.by,
      ...(settings.tasksApi
        ? {
            tasks: tasksApi({
              url: settings.tasksApi.url,
              token: passwordFromCommand(settings.tasksApi.tokenCommand),
            }),
          }
        : {}),
      ...(settings.commander
        ? {
            waker: commanderWaker({
              url: settings.commander.url,
              token: passwordFromCommand(settings.commander.tokenCommand),
            }),
          }
        : {}),
      merger: githubCommandLineMerger(settings.githubCommand),
    });
  }
}
