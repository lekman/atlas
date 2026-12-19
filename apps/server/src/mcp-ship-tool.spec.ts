// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { openMcp, type McpHarness } from "../tests/fixtures/mcp-client";
import { readDataset } from "./store";

let mcp: McpHarness;

beforeEach(async () => {
  mcp = await openMcp();
});

afterEach(async () => {
  await mcp.client.close();
});

/** An agent's ship name, as the API serves it. */
async function served(id: string): Promise<string | undefined> {
  const response = await mcp.api.handle(
    new Request("http://atlas.test/api/dataset"),
  );
  const dataset = (await response!.json()) as {
    agents: { id: string; shipName?: string }[];
  };
  return dataset.agents.find((a) => a.id === id)?.shipName;
}

describe("name_ship", () => {
  test("names the ship in /api/dataset, and leaves the agent's own name", async () => {
    const before = readDataset(mcp.database).agents;
    const { isError } = await mcp.call("name_ship", {
      agentId: "test-runner",
      name: "  Passed On My Machine ",
    });
    expect(isError).toBe(false);
    expect(await served("test-runner")).toBe("Passed On My Machine");
    expect(await served("invoices")).toBeUndefined();
    const { value } = await mcp.call("list_agents", {});
    expect((value as { agents: unknown[] }).agents).toContainEqual(
      expect.objectContaining({
        id: "test-runner",
        shipName: "Passed On My Machine",
      }),
    );
    expect(readDataset(mcp.database).agents).toEqual(before);
  });

  test("renames a ship, and takes its name away with null", async () => {
    for (const name of ["First Draft", "Second Thoughts"])
      await mcp.call("name_ship", { agentId: "test-runner", name });
    expect(await served("test-runner")).toBe("Second Thoughts");
    await mcp.call("name_ship", { agentId: "test-runner", name: null });
    expect(await served("test-runner")).toBeUndefined();
  });

  test("refuses another ship's name, an unknown agent, and a name that is empty or too long", async () => {
    await mcp.call("name_ship", { agentId: "test-runner", name: "Mine" });
    const refused = [
      { agentId: "invoices", name: "MINE" },
      { agentId: "nobody", name: "Nobody's Vessel" },
      { agentId: "invoices", name: "  " },
      { agentId: "invoices", name: "x".repeat(61) },
    ];
    for (const input of refused)
      expect((await mcp.call("name_ship", input)).isError).toBe(true);
    expect(await served("invoices")).toBeUndefined();
  });
});
