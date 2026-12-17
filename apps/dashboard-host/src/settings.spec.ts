import { describe, expect, test } from "bun:test";
import { HostEnvironment } from "./settings";

const place = {
  codeFolder: "/repo/apps/dashboard-host",
  workingFolder: "/work",
  bun: "/bin/bun",
  home: "/Users/fallback",
};

describe("HostEnvironment", () => {
  test("puts Homebrew ahead of PATH, or of the system's when there is none", () => {
    expect(HostEnvironment.searchPath({ PATH: "/usr/bin" })).toBe(
      "/opt/homebrew/bin:/usr/local/bin:/usr/bin",
    );
    expect(HostEnvironment.searchPath({})).toBe(
      "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",
    );
  });

  test("reads the folders, relay mode and hc from the environment", () => {
    const got = HostEnvironment.settings(
      {
        HOME: "/Users/kestrel",
        PATH: "/usr/bin",
        DASHBOARD_HOME: "~/vault/_Dashboard Sync",
        DASHBOARD_VAULT: "/vault",
        DASHBOARD_RELAY_ONLY: "1",
        HERDR_HC: "/opt/hc",
        COMMANDER_DAY_CONFIG: "/day.json",
        ATLAS_SERVER_URL: "https://atlas.example",
      },
      place,
    );
    expect(got.hc.path).toBe("/opt/hc");
    expect(got.hc.environment.PATH).toBe(
      "/opt/homebrew/bin:/usr/local/bin:/usr/bin",
    );
    expect(got.tasks.configurationFolder).toBe("~/vault/_Dashboard Sync");
    expect(got.tasks.vault).toBe("/vault");
    expect(got.tasks.jiraScript).toBe(
      "/repo/apps/dashboard-host/src/jira/main.ts",
    );
    expect(got.commander.relayOnly).toBe(true);
    expect(got.commander.dayConfiguration).toBe("/day.json");
    expect(got.commander.atlasUrl).toBeUndefined();
  });

  test("falls back as the Python host did", () => {
    const got = HostEnvironment.settings(
      { DASHBOARD_HOME: "", HERDR_HC: "" },
      place,
    );
    expect(got.hc.path).toBe("/Users/fallback/.local/bin/hc");
    expect(got.tasks.configurationFolder).toBeUndefined();
    expect(got.tasks.vault).toBeUndefined();
    expect(got.commander.relayOnly).toBe(false);
    expect(got.commander.dayConfiguration).toBe(
      "/Users/fallback/.claude/commander/day.json",
    );
  });

  test("names the Atlas server, except for a relay", () => {
    const ATLAS_SERVER_URL = "https://atlas.example";
    const named = (more: Record<string, string>) =>
      HostEnvironment.settings({ ATLAS_SERVER_URL, ...more }, place).commander
        .atlasUrl;
    expect(named({})).toBe(ATLAS_SERVER_URL);
    expect(named({ DASHBOARD_RELAY_ONLY: "1" })).toBeUndefined();
  });
});
