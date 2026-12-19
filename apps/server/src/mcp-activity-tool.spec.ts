// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { type McpHarness, openMcp } from "../tests/fixtures/mcp-client";
import { listEvents, readDataset } from "./store";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

describe("report_activity", () => {
  test("shows on the agent in /api/dataset and logs no event", async () => {
    const before = listEvents(mcp.database).length;
    const { value, isError } = await mcp.call("report_activity", {
      agentId: "test-runner",
      activity: "editing",
      contextTokens: 93_000,
    });
    expect(isError).toBe(false);
    expect(value).toEqual({ changed: true });
    expect(listEvents(mcp.database)).toHaveLength(before);
    const response = await mcp.api.handle(
      new Request("http://atlas.test/api/dataset"),
    );
    const dataset = (await response!.json()) as {
      agents: { id: string; activity?: string; contextTokens?: number }[];
    };
    const agent = dataset.agents.find((a) => a.id === "test-runner");
    expect(agent?.activity).toBe("editing");
    expect(agent?.contextTokens).toBe(93_000);
    // Stored data is unchanged: activity is laid over, never written.
    expect(
      readDataset(mcp.database).agents.find((a) => a.id === "test-runner"),
    ).not.toHaveProperty("activity");
  });

  test("the same again is no change", async () => {
    const reading = {
      agentId: "test-runner",
      activity: "git",
      contextTokens: 50_000,
    };
    await mcp.call("report_activity", reading);
    const { value } = await mcp.call("report_activity", {
      ...reading,
      contextTokens: 52_000,
    });
    expect(value).toEqual({ changed: false });
  });

  test("refuses an unknown agent and a word outside the set", async () => {
    const unknown = await mcp.call("report_activity", {
      agentId: "nobody",
      activity: "reading",
      contextTokens: null,
    });
    expect(unknown.isError).toBe(true);
    const free = await mcp.call("report_activity", {
      agentId: "test-runner",
      activity: "reading src/secret.ts",
      contextTokens: null,
    });
    expect(free.isError).toBe(true);
  });
});
