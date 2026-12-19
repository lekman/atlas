// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { busyDataset, sampleDataset } from "@atlas/fixtures";

import { GalaxyLayout } from "./layout";
import {
  BELT,
  PLANET_ORBITS,
  PLANET_RADIUS,
  STAR_RADIUS,
  SYSTEM_SPACING,
} from "./types";
import { Vectors } from "./vectors";

describe("GalaxyLayout", () => {
  const galaxy = GalaxyLayout.build(sampleDataset);

  it("lays out the same data the same way", () => {
    expect(GalaxyLayout.build(sampleDataset)).toEqual(galaxy);
  });

  it("puts one system per client, neighbours about 2,470 apart", () => {
    expect(galaxy.systems.map((s) => s.id)).toEqual(
      sampleDataset.clients.map((c) => c.id),
    );
    const [a, b] = galaxy.systems;
    if (a && b)
      expect(Vectors.distance(a.position, b.position)).toBeCloseTo(
        SYSTEM_SPACING,
        0,
      );
  });

  it("keeps every planet on an orbit between 150 and 255 around its own star", () => {
    for (const planet of galaxy.planets) {
      expect(planet.orbit).toBeGreaterThanOrEqual(PLANET_ORBITS[0]);
      expect(planet.orbit).toBeLessThanOrEqual(PLANET_ORBITS[1]);
      const star = galaxy.systems.find(
        (s) => s.id === planet.systemId,
      )!.position;
      for (const t of [0, 500, 5000])
        expect(
          Vectors.distance(GalaxyLayout.planetAt(galaxy, planet, t), star),
        ).toBeCloseTo(planet.orbit, 6);
    }
  });

  it("sizes every planet in PLANET_RADIUS, and the star four times the middle one", () => {
    const busy = GalaxyLayout.build(busyDataset);
    for (const planet of [...galaxy.planets, ...busy.planets]) {
      expect(planet.radius).toBeGreaterThanOrEqual(PLANET_RADIUS[0]);
      expect(planet.radius).toBeLessThanOrEqual(PLANET_RADIUS[1]);
    }
    const middle = (PLANET_RADIUS[0] + PLANET_RADIUS[1]) / 2;
    expect(STAR_RADIUS / middle).toBeCloseTo(4, 1);
  });

  it("leaves a star's radius of open space between the star and the nearest rocks", () => {
    // A planet's rocks reach 17 past its radius; the belt starts at BELT[0].
    const planetRocks = PLANET_ORBITS[0] - PLANET_RADIUS[1] - 17;
    for (const nearest of [planetRocks, BELT[0]])
      expect(nearest - STAR_RADIUS).toBeGreaterThanOrEqual(STAR_RADIUS);
  });

  it("gives each planet of a system its own orbit", () => {
    for (const system of galaxy.systems) {
      const orbits = galaxy.planets
        .filter((p) => p.systemId === system.id)
        .map((p) => p.orbit);
      expect(new Set(orbits).size).toBe(orbits.length);
    }
  });

  it("clusters tasks at their planet and puts loose ones in the belt", () => {
    const busy = GalaxyLayout.build(busyDataset);
    for (const task of busy.tasks) {
      if (task.planetId) {
        const planet = busy.planets.find((p) => p.id === task.planetId)!;
        expect(task.orbit).toBeGreaterThanOrEqual(planet.radius + 7);
        expect(task.orbit).toBeLessThanOrEqual(planet.radius + 17);
      } else {
        expect(task.orbit).toBeGreaterThanOrEqual(BELT[0]);
        expect(task.orbit).toBeLessThanOrEqual(BELT[1]);
      }
      const at = GalaxyLayout.taskAt(busy, task, 100);
      expect(at.every(Number.isFinite)).toBe(true);
    }
    expect(busy.tasks.length).toBe(busyDataset.items.length);
  });

  it("marks the home client and the named companies as companies, and the rest as clients", () => {
    const named = sampleDataset.clients.find((c) => !c.home)!.id;
    const systems = GalaxyLayout.systems(sampleDataset, [named]);
    for (const s of systems)
      expect(s.company).toBe(
        s.id === named ||
          sampleDataset.clients.find((c) => c.id === s.id)?.home === true,
      );
  });
});
