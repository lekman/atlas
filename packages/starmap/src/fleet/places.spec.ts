// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { GalaxyLayout } from "../layout";
import { STAR_RADIUS } from "../types";
import { Vectors } from "../vectors";
import { ShipPlaces } from "./places";
import { PARKING } from "./types";

const galaxy = GalaxyLayout.build(sampleDataset);

describe("ShipPlaces", () => {
  it("homes a ship at its first item's planet, else its system's first planet", () => {
    const task = galaxy.tasks.find((t) => t.planetId)!;
    expect(ShipPlaces.home(galaxy, task.systemId, [task.id])).toBe(
      task.planetId,
    );
    const system = galaxy.planets[0]!.systemId;
    expect(ShipPlaces.home(galaxy, system, [])).toBe(
      galaxy.planets.find((p) => p.systemId === system)!.id,
    );
  });

  it("parks ships on rings outside their planet, one slot apart", () => {
    const planet = galaxy.planets[0]!;
    const centre = GalaxyLayout.planetAt(galaxy, planet, 0);
    const first = Vectors.distance(
      ShipPlaces.parking(galaxy, planet.systemId, planet.id, 0, 0),
      centre,
    );
    const second = Vectors.distance(
      ShipPlaces.parking(galaxy, planet.systemId, planet.id, 1, 0),
      centre,
    );
    expect(first).toBeGreaterThan(planet.radius + 15);
    expect(second - first).toBeCloseTo(2.6, 0);
  });

  it("parks ships at a star 39 units off its surface, whatever the star's size", () => {
    const system = galaxy.systems[0]!;
    const parked = ShipPlaces.parking(galaxy, system.id, null, 0, 0);
    const flat = Vectors.distance([parked[0], 0, parked[2]], system.position);
    expect(flat - STAR_RADIUS).toBeCloseTo(PARKING.star + PARKING.offset, 6);
  });

  it("holds station just outside a task's rock", () => {
    const task = galaxy.tasks[0]!;
    const rock = GalaxyLayout.taskAt(galaxy, task, 0);
    const at = ShipPlaces.at(
      galaxy,
      { kind: "task", id: task.id },
      task.systemId,
      0,
      0,
    );
    expect(Vectors.distance(at, rock)).toBeGreaterThan(task.size);
  });

  it("homes a ship at the planet of the first item in its own order", () => {
    const withPlanets = galaxy.tasks.filter((t) => t.planetId);
    const a = withPlanets[0]!;
    const b = withPlanets.find((t) => t.planetId !== a.planetId);
    if (!b) return;
    expect(ShipPlaces.home(galaxy, b.systemId, [b.id, a.id])).toBe(b.planetId);
  });
});
