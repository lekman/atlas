import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { ServedDataset, ShipName } from "./ship-name";

describe("ShipName", () => {
  it("reads the name an agent chose, and null without one", () => {
    expect(ShipName.of({ id: "a", shipName: "Measure Twice" })).toBe(
      "Measure Twice",
    );
    expect(ShipName.of({ id: "a" })).toBeNull();
    expect(ShipName.of({ id: "a", shipName: "" })).toBeNull();
    expect(ShipName.of({ id: "a", shipName: 7 })).toBeNull();
  });

  it("keeps the name when a served dataset is read", () => {
    const [first, ...others] = sampleDataset.agents;
    const read = ServedDataset.parse({
      ...sampleDataset,
      agents: [{ ...first, shipName: "Measure Twice" }, ...others],
    });
    expect(read.agents.map(ShipName.of)).toEqual([
      "Measure Twice",
      ...others.map(() => null),
    ]);
  });
});
