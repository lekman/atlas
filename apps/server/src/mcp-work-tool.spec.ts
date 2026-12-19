// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { type McpHarness, openMcp } from "../tests/fixtures/mcp-client";
import { byUrgency } from "./mcp-work-tool";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

describe("byUrgency", () => {
  const item = sampleDataset.items[0]!;

  test("puts higher priority first, then the earlier planned day", () => {
    const high = { ...item, priority: "high" as const };
    const low = { ...item, priority: "low" as const };
    expect(byUrgency(high, low)).toBeLessThan(0);
    const soon = { ...high, scheduledFor: "2026-01-02" };
    const later = { ...high, scheduledFor: "2026-03-04" };
    const { scheduledFor: _, ...unplanned } = high;
    expect(byUrgency(soon, later)).toBeLessThan(0);
    expect(byUrgency(later, unplanned)).toBeLessThan(0);
  });
});

describe("list_my_work", () => {
  test("puts the agent's own work first, then its client's", async () => {
    const { value } = await mcp.call("list_my_work", {
      agentId: "test-runner",
    });
    const work = value as {
      clientId: string;
      workingOn: { id: string }[];
      open: { id: string; priority: string }[];
    };
    const agent = sampleDataset.agents.find(
      (candidate) => candidate.id === "test-runner",
    )!;
    expect(work.clientId).toBe("halcyon");
    expect(work.workingOn.map((item) => item.id)).toEqual(agent.workingOn);
    const order = ["high", "normal", "low"];
    const ranks = work.open.map((item) => order.indexOf(item.priority));
    expect(ranks).toEqual([...ranks].sort((left, right) => left - right));
    for (const item of work.open)
      expect(agent.workingOn).not.toContain(item.id);
  });

  test("refuses an unknown agent", async () => {
    const { value, isError } = await mcp.call("list_my_work", {
      agentId: "nobody",
    });
    expect(isError).toBe(true);
    expect(String(value)).toContain("no agent nobody");
  });
});
