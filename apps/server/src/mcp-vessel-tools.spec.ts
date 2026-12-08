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

const eventTypes = () =>
  listEvents(mcp.database).map((stored) => stored.event.type);

describe("launch_vessel", () => {
  test("adds a vessel that list_agents shows with its parent", async () => {
    const launched = await mcp.call("launch_vessel", {
      parentId: "schema",
      vesselId: "drill-notes",
      name: "Drill notes",
      workingOn: ["weekend-drill"],
      note: "Writing up the drill steps",
    });
    expect(launched.isError).toBe(false);
    const { agents } = (await mcp.call("list_agents")).value as {
      agents: { id: string; parentId?: string }[];
    };
    expect(agents.find((agent) => agent.id === "drill-notes")?.parentId).toBe(
      "schema",
    );
    expect(
      readDataset(mcp.database).agents.find(
        (agent) => agent.id === "drill-notes",
      ),
    ).toMatchObject({
      groupId: "go-live",
      reach: "none",
      status: "running",
      workingOn: ["weekend-drill"],
    });
    expect(eventTypes()).toEqual(["agent-launched"]);
  });

  test("refuses a missing parent, a taken id and an unknown item", async () => {
    const launch = {
      parentId: "schema",
      vesselId: "drill-notes",
      name: "Drill notes",
      note: "Writing up the drill steps",
    };
    const missing = await mcp.call("launch_vessel", {
      ...launch,
      parentId: "nobody",
    });
    expect(missing.isError).toBe(true);
    expect(String(missing.value)).toContain("no agent nobody");
    const taken = await mcp.call("launch_vessel", {
      ...launch,
      vesselId: "portal",
    });
    expect(taken.isError).toBe(true);
    expect(String(taken.value)).toContain("portal already exists");
    const unknown = await mcp.call("launch_vessel", {
      ...launch,
      workingOn: ["nothing"],
    });
    expect(unknown.isError).toBe(true);
    expect(listEvents(mcp.database)).toHaveLength(0);
  });
});

describe("return_vessel", () => {
  test("removes a vessel and refuses an agent that is not one", async () => {
    await mcp.call("launch_vessel", {
      parentId: "schema",
      vesselId: "issuer-check",
      name: "Issuer check",
      note: "Tracing the issuer",
    });
    const notVessel = await mcp.call("return_vessel", {
      vesselId: "schema",
      note: "Done",
    });
    expect(notVessel.isError).toBe(true);
    expect(String(notVessel.value)).toContain("not a launched vessel");
    const returned = await mcp.call("return_vessel", {
      vesselId: "issuer-check",
      note: "Done",
    });
    expect(returned.isError).toBe(false);
    expect(readDataset(mcp.database)).toEqual(sampleDataset);
    const again = await mcp.call("return_vessel", {
      vesselId: "issuer-check",
      note: "Again",
    });
    expect(again.isError).toBe(true);
    expect(eventTypes()).toEqual(["agent-launched", "agent-returned"]);
  });
});
