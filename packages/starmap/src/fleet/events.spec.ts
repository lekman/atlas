// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { GalaxyLayout } from "../layout";
import { FleetEvents } from "./events";
import { Fleet } from "./fleet";

const galaxy = GalaxyLayout.build(sampleDataset);

describe("FleetEvents", () => {
  it("ignores events for ships it does not know, and kinds it does not draw", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    expect(
      FleetEvents.apply(
        fleet,
        { type: "status-change", agentId: "nobody", to: "idle", text: "x" },
        0,
      ),
    ).toEqual([]);
    expect(
      FleetEvents.apply(
        fleet,
        { type: "agent-message", from: "nobody", to: "nobody", text: "x" },
        0,
      ),
    ).toEqual([]);
    expect(
      FleetEvents.apply(
        fleet,
        { type: "agent-returned", agentId: "nobody", text: "x" },
        0,
      ),
    ).toEqual([]);
  });

  it("holds a ship where it is when its status keeps it there", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship =
      [...fleet.ships.values()].find((s) => s.status === "idle") ??
      [...fleet.ships.values()][0]!;
    const target = ship.target;
    FleetEvents.status(fleet, ship, ship.status, 0);
    expect(ship.target).toEqual(target);
    expect(ship.trip).toBeNull();
  });
});
