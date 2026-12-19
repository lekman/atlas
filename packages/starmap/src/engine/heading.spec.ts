// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Vectors } from "../vectors";
import { Heading } from "./heading";

const galaxy = GalaxyLayout.build(sampleDataset);

describe("Heading", () => {
  it("faces the rock it works on, without burning", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship = [...fleet.ships.values()][0]!;
    const bearing = Heading.of(fleet, ship, [0, 0, 0], [0, 0, 10], 5, false);
    expect(bearing).toEqual({ heading: [0, 0, 1], thrust: 0 });
  });

  it("burns along its path, then flips at the midpoint and eases off at the end", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship = [...fleet.ships.values()].find((s) => !s.trip)!;
    const target =
      galaxy.planets.find((p) => p.systemId !== ship.systemId) ??
      galaxy.planets[0]!;
    fleet.send(ship, { kind: "planet", id: target.id }, 0);
    const duration = ship.trip!.plan.duration;
    const at = (t: number) =>
      Heading.of(fleet, ship, fleet.position(ship.id, t)!, null, t, false);
    const early = at(duration * 0.25);
    const late = at(duration * 0.75);
    expect(early.thrust).toBe(1);
    expect(Vectors.length(early.heading)).toBeCloseTo(1, 6);
    expect(Vectors.dot(early.heading, late.heading)).toBeLessThan(0);
    expect(at(duration * 0.99).thrust).toBe(0.15);
  });

  it("burns nothing under reduced motion", () => {
    const fleet = Fleet.fromDataset(sampleDataset, galaxy);
    const ship = [...fleet.ships.values()][0]!;
    expect(Heading.of(fleet, ship, [0, 0, 0], null, 3, true)).toEqual({
      heading: [1, 0, 0],
      thrust: 0,
    });
  });
});
