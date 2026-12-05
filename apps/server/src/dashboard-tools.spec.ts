import { describe, expect, test } from "bun:test";

import { dashboardTools, isDashboardTool } from "./dashboard-tools";

describe("the dashboard tools", () => {
  test("allow the reads and sends of the console's Terminal view", () => {
    expect(isDashboardTool("herdr_screen")).toBe(true);
    expect(isDashboardTool("herdr_send")).toBe(true);
  });

  test("refuse a tool the sidebar does not call", () => {
    expect(isDashboardTool("sync_jira")).toBe(false);
    expect(isDashboardTool("")).toBe(false);
  });

  test("are listed once each, in order", () => {
    expect([...dashboardTools].sort()).toEqual([...dashboardTools]);
    expect(new Set(dashboardTools).size).toBe(dashboardTools.length);
  });
});
