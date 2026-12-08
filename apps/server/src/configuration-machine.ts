import { dirname, join } from "node:path";

/**
 * The commands and files on this machine that the server reads: the
 * dashboard MCP server, the sidebar and console pages, and Commander's
 * roster. Each is left out when its variable is not set.
 */
export interface MachineConfiguration {
  /**
   * The command that starts the dashboard MCP server over stdio, which the
   * sidebar page's `host:dashboard` calls reach: `ATLAS_DASHBOARD_MCP_COMMAND`,
   * the program and its arguments, quoted where they hold spaces. Without
   * it those calls answer that the server is not connected.
   */
  dashboardCommand?: string;
  /**
   * The built sidebar page (`apps/sidebar/dist/index.html`, built with this
   * machine's `sidebar.config.json`) that `/sidebar` serves:
   * `ATLAS_SIDEBAR_FILE`. Without it `/sidebar` is not found.
   */
  sidebarFile?: string;
  /**
   * The console's built page, served at `/console`. Defaults to
   * `dist-console/console.html` beside the sidebar's `dist/`.
   */
  consoleFile?: string;
  /**
   * Commander's roster (`~/.claude/commander.json`), kept in step with
   * Atlas's agents: `ATLAS_ROSTER`. See `roster-source.ts`.
   */
  rosterFile?: string;
  /**
   * What each roster machine means in Atlas (host name, account, reach):
   * `ATLAS_ROSTER_MACHINES`, a JSON file on this machine.
   */
  rosterMachinesFile?: string;
}

/** Reads the dashboard command, the sidebar and console pages, and the roster files. */
export function readMachineConfiguration(
  environment: Record<string, string | undefined>,
): MachineConfiguration {
  const dashboardCommand = environment.ATLAS_DASHBOARD_MCP_COMMAND?.trim();
  const sidebarFile = environment.ATLAS_SIDEBAR_FILE?.trim();
  const consoleFile =
    environment.ATLAS_CONSOLE_FILE?.trim() ||
    (sidebarFile
      ? join(dirname(dirname(sidebarFile)), "dist-console", "console.html")
      : undefined);
  const rosterFile = environment.ATLAS_ROSTER?.trim();
  const rosterMachinesFile = environment.ATLAS_ROSTER_MACHINES?.trim();
  return {
    ...(dashboardCommand ? { dashboardCommand } : {}),
    ...(sidebarFile ? { sidebarFile } : {}),
    ...(consoleFile ? { consoleFile } : {}),
    ...(rosterFile ? { rosterFile } : {}),
    ...(rosterMachinesFile ? { rosterMachinesFile } : {}),
  };
}
