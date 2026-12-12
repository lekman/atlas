import { describe, expect, test } from "bun:test";

import { readConfiguration } from "../configuration";
import { DashboardStartup } from "./dashboard";

describe("DashboardStartup", () => {
  test("wires nothing without a dashboard command", () => {
    expect(DashboardStartup.create(readConfiguration({}))).toEqual({});
  });

  test("wires the dashboard host and the Herdr reader from a dashboard command", () => {
    const commands: string[] = [];
    const parts = DashboardStartup.create(
      readConfiguration({ ATLAS_DASHBOARD_MCP_COMMAND: "dashboard-host" }),
      (command) => {
        commands.push(command);
        return () => Promise.reject(new Error("not started in a test"));
      },
    );
    expect(parts.dashboard).toBeDefined();
    expect(parts.herdr?.health().ok).toBe(true);
    expect(commands).toEqual(["dashboard-host"]);
  });
});
