import { describe, expect, test } from "bun:test";

import { stdioConnector } from "./dashboard-connector";

describe("stdioConnector", () => {
  test("refuses an empty command before it starts anything", () => {
    expect(() => stdioConnector("   ")).toThrow(
      "ATLAS_DASHBOARD_MCP_COMMAND is empty",
    );
  });

  test("starts nothing until the first call", () => {
    expect(typeof stdioConnector("/nonexistent/dashboard-server")).toBe(
      "function",
    );
  });
});
