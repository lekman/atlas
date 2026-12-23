import { describe, expect, it } from "bun:test";

import { fleetClientId, fleetDataset } from "./fleet";

describe("fleetDataset", () => {
  it("has five clients beside the home company, and twenty agents", () => {
    const clients = fleetDataset.clients.filter((c) => c.id !== "ashgrove");
    expect(clients).toHaveLength(5);
    expect(fleetDataset.agents).toHaveLength(20);
  });

  it("gives the new client a group with agents at work on its tasks", () => {
    const group = fleetDataset.groups.find((g) => g.clientId === fleetClientId);
    const crew = fleetDataset.agents.filter((a) => a.groupId === group?.id);
    const tasks = new Set(fleetDataset.items.map((i) => i.id));
    expect(crew.map((a) => a.name)).toEqual(["Catalogue", "Checkout"]);
    expect(crew.flatMap((a) => a.workingOn).every((t) => tasks.has(t))).toBe(
      true,
    );
  });
});
