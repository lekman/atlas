import type { DashboardHostSettings } from "@atlas/dashboard-host-adapters";

/** Where the stdio host runs: its code folder, its working folder, its bun and the home folder. */
export interface Place {
  /** apps/dashboard-host. */
  codeFolder: string;
  /** The working folder (process.cwd()). */
  workingFolder: string;
  /** The bun running the host (process.execPath). */
  bun: string;
  /** The home folder when HOME is not set. */
  home: string;
}

/**
 * The stdio host's settings from its environment, read as the Python host
 * read them: DASHBOARD_HOME, DASHBOARD_VAULT, DASHBOARD_RELAY_ONLY, HERDR_HC,
 * ATLAS_SERVER_URL and COMMANDER_DAY_CONFIG, with Homebrew's folders put ahead of PATH,
 * since the Claude desktop app starts servers with a short PATH.
 */
export class HostEnvironment {
  /** PATH with /opt/homebrew/bin and /usr/local/bin first. */
  static searchPath(environment: Record<string, string | undefined>): string {
    return [
      "/opt/homebrew/bin",
      "/usr/local/bin",
      environment.PATH ?? "/usr/bin:/bin",
    ].join(":");
  }

  /** Every setting the host's tools take. */
  static settings(
    environment: Record<string, string | undefined>,
    place: Place,
  ): DashboardHostSettings {
    const searchPath = HostEnvironment.searchPath(environment);
    const full = { ...environment, PATH: searchPath };
    const home = environment.HOME || place.home;
    return {
      hc: {
        path: environment.HERDR_HC || `${home}/.local/bin/hc`,
        environment: full,
      },
      tasks: {
        ...(environment.DASHBOARD_HOME
          ? { configurationFolder: environment.DASHBOARD_HOME }
          : {}),
        ...(environment.DASHBOARD_VAULT
          ? { vault: environment.DASHBOARD_VAULT }
          : {}),
        codeFolder: place.codeFolder,
        home,
        searchPath,
        workingFolder: place.workingFolder,
        bun: place.bun,
        jiraScript: `${place.codeFolder}/src/jira/main.ts`,
        environment: full,
      },
      commander: {
        relayOnly: environment.DASHBOARD_RELAY_ONLY === "1",
        searchPath,
        environment: full,
        dayConfiguration:
          environment.COMMANDER_DAY_CONFIG ||
          `${home}/.claude/commander/day.json`,
        home,
        // A relay sends each request on as the page queued it, so it keeps to its own settings.
        ...(environment.ATLAS_SERVER_URL &&
        environment.DASHBOARD_RELAY_ONLY !== "1"
          ? { atlasUrl: environment.ATLAS_SERVER_URL }
          : {}),
      },
    };
  }
}
