import { sampleDataset } from "@atlas/fixtures";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { openMcp, type McpHarness } from "../tests/fixtures/mcp-client";
import { listEvents, readDataset } from "./store";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

describe("list_agents", () => {
  test("names every agent with its client", async () => {
    const { value } = await mcp.call("list_agents");
    const { agents, unknownClaimers } = value as {
      agents: { id: string; clientId: string }[];
      unknownClaimers: { count: number; names: string[] };
    };
    expect(agents).toHaveLength(sampleDataset.agents.length);
    expect(unknownClaimers).toEqual({ count: 0, names: [] });
    expect(agents.find((agent) => agent.id === "test-runner")?.clientId).toBe(
      "halcyon",
    );
  });
});

describe("report_status", () => {
  test("changes the agent and logs one event", async () => {
    const { isError } = await mcp.call("report_status", {
      agentId: "test-runner",
      status: "waiting",
      note: "Needs the drill window",
    });
    expect(isError).toBe(false);
    const agent = readDataset(mcp.database).agents.find(
      (candidate) => candidate.id === "test-runner",
    );
    expect(agent).toMatchObject({
      status: "waiting",
      note: "Needs the drill window",
    });
    expect(listEvents(mcp.database)).toHaveLength(1);
  });

  test("for an unknown agent is a tool error", async () => {
    const { value, isError } = await mcp.call("report_status", {
      agentId: "nobody",
      status: "idle",
      note: "Gone",
    });
    expect(isError).toBe(true);
    expect(String(value)).toContain("no agent nobody");
    expect(listEvents(mcp.database)).toHaveLength(0);
  });

  test("refuses a status the model does not have", async () => {
    const { isError } = await mcp.call("report_status", {
      agentId: "test-runner",
      status: "sleeping",
      note: "Zzz",
    });
    expect(isError).toBe(true);
    expect(listEvents(mcp.database)).toHaveLength(0);
  });
});

describe("send_message", () => {
  test("logs a message between two known agents", async () => {
    const sent = await mcp.call("send_message", {
      from: "schema",
      to: "test-runner",
      text: "Rehearsal at ten",
    });
    expect(sent.isError).toBe(false);
    const unknown = await mcp.call("send_message", {
      from: "schema",
      to: "nobody",
      text: "Hello",
    });
    expect(unknown.isError).toBe(true);
    expect(listEvents(mcp.database).map((stored) => stored.event.type)).toEqual(
      ["agent-message"],
    );
  });
});
