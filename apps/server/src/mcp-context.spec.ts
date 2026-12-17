import { sampleDataset } from "@atlas/fixtures";
import { describe, expect, test } from "bun:test";

import { openDatabase } from "./database";
import type { Machine } from "./machines";
import { mcpContext } from "./mcp-context";
import { seedDataset } from "./store";

const machine: Machine = {
  id: "mini",
  nodeStableId: "node-1",
  clients: ["kestrel"],
  issuedAt: "2026-01-01T00:00:00Z",
};

function contextFor(scope?: Machine) {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  return mcpContext({
    database,
    version: "0.0.0-test",
    record: () => {
      throw new Error("not used");
    },
    ...(scope ? { machine: scope } : {}),
  });
}

describe("mcpContext", () => {
  test("reads the stored dataset", () => {
    expect(contextFor().read()).toEqual(sampleDataset);
  });

  test("answers as atlas, or as the calling machine", () => {
    expect(contextFor().answerer).toBe("atlas");
    expect(contextFor(machine).answerer).toBe("machine:mini");
  });

  test("lists no unknown claims when none are given", () => {
    expect(contextFor().unknownClaims()).toEqual([]);
  });

  test("a machine sees only the clients in its scope", () => {
    const context = contextFor(machine);
    expect(context.visible("kestrel")).toBe(true);
    expect(context.visible("halcyon")).toBe(false);
    expect(contextFor().visible("halcyon")).toBe(true);
  });

  test("a machine reads no task of another client, so no tool can show one", () => {
    const { items } = contextFor(machine).read();
    expect(items.length).toBeGreaterThan(0);
    expect(new Set(items.map((item) => item.clientId))).toEqual(
      new Set(["kestrel"]),
    );
  });

  test("an agent outside the machine's scope reads as missing", () => {
    const context = contextFor(machine);
    const dataset = context.read();
    expect(context.agentNamed(dataset, "test-runner")).toBeUndefined();
    expect(contextFor().agentNamed(dataset, "test-runner")?.id).toBe(
      "test-runner",
    );
    expect(contextFor().agentNamed(dataset, "nobody")).toBeUndefined();
  });
});
