import { describe, expect, test } from "bun:test";

import { KEPT_FOR, READS } from "./dashboard-cache-tools";
import type { DashboardTool } from "./dashboard-tools";

describe("the dashboard cache's tools", () => {
  test("every kept tool only reads", () => {
    for (const tool of Object.keys(KEPT_FOR))
      expect(READS.has(tool as DashboardTool)).toBe(true);
  });
});
