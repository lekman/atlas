import { describe, expect, test } from "bun:test";
import { ToolList } from "@atlas/dashboard-host";
import { DashboardHost, type DashboardHostSettings } from "./dashboard-host";

/** Settings that reach nothing real: no hc, an empty configuration folder. */
function settings(relayOnly: boolean): DashboardHostSettings {
  const folder = "/nonexistent/dashboard-home";
  return {
    hc: { path: "/nonexistent/hc", environment: {} },
    tasks: {
      configurationFolder: folder,
      vault: "/nonexistent/vault",
      codeFolder: "/nonexistent/code",
      home: "/nonexistent/home",
      searchPath: "/usr/bin:/bin",
      workingFolder: "/",
      bun: process.execPath,
      jiraScript: "/nonexistent/jira.ts",
    },
    commander: {
      relayOnly,
      searchPath: "/usr/bin:/bin",
      environment: {},
      dayConfiguration: "/nonexistent/day.json",
      home: "/nonexistent/home",
    },
  };
}

const log = {
  lines: [] as unknown[][],
  write(...parts: unknown[]) {
    this.lines.push(parts);
  },
};

describe("DashboardHost", () => {
  test("has code for every tool it lists, and none it does not", () => {
    const names = Object.keys(
      DashboardHost.handlers(settings(false), { log }),
    ).sort();
    expect(names).toEqual(
      ToolList.all()
        .map((t) => t.name)
        .sort(),
    );
  });

  test("lists all 35 tools, or a relay's four", () => {
    expect(DashboardHost.create(settings(false), { log }).list).toHaveLength(
      35,
    );
    expect(DashboardHost.create(settings(true), { log }).list).toHaveLength(4);
  });

  test("answers a Herdr tool without hc as the Python host did", async () => {
    const host = DashboardHost.create(settings(false), { log });
    const got = await host.call("herdr_screen", { address: "t3" });
    expect(got.isError).toBe(true);
    expect(got.content[0]?.text).toBe(
      "Herdr isn't installed on this computer (no hc at /nonexistent/hc)",
    );
  });

  test("an unknown tool is method not found", async () => {
    const host = DashboardHost.create(settings(false), { log });
    await expect(host.call("dashboard", {})).rejects.toMatchObject({
      code: -32601,
    });
  });
});
