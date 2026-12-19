// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Stages } from "./stage";

const galaxy = GalaxyLayout.build(sampleDataset);

describe("Stages", () => {
  it("gives the rig every ship, planet and system, and null for unknown ones", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const stage = Stages.stage(fleet, galaxy, 0, false);
    expect(stage.ship(sampleDataset.agents[0]!.id)).not.toBeNull();
    expect(stage.planet(galaxy.planets[0]!.id)?.radius).toBe(
      galaxy.planets[0]!.radius,
    );
    expect(stage.system(galaxy.systems[0]!.id)).toEqual(
      galaxy.systems[0]!.position,
    );
    expect(stage.systems()).toHaveLength(galaxy.systems.length);
    expect(stage.ship("nobody")).toBeNull();
    expect(stage.planet("nowhere")).toBeNull();
  });

  it("gives the director its cast", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const cast = Stages.cast(fleet, galaxy);
    expect(cast.ships).toHaveLength(fleet.ships.size);
    expect(cast.systems).toEqual(galaxy.systems.map((s) => s.id));
  });
});
