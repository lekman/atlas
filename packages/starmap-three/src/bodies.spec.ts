import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";
import { GalaxyLayout } from "@atlas/starmap";

import { Bodies } from "./bodies";

const galaxy = GalaxyLayout.build(sampleDataset);
const detail = { segments: 16, textureWidth: 32 };

describe("Bodies", () => {
  it("builds a world for every workstream", () => {
    const bodies = new Bodies();
    bodies.build(galaxy, detail);
    const named = new Set<string>();
    bodies.group.traverse((o) => void (o.name && named.add(o.name)));
    for (const planet of galaxy.planets.filter(
      (p) => p.design !== "ring-habitat" && p.design !== "belt-station",
    ))
      expect(named.has(planet.id)).toBe(true);
  });

  it("moves planets to where the frame puts them", () => {
    const bodies = new Bodies();
    bodies.build(galaxy, detail);
    const planet = galaxy.planets[0]!;
    bodies.update([{ id: planet.id, position: [1, 2, 3] }], 0);
    let found = false;
    bodies.group.traverse(
      (o) =>
        void (
          o.position.x === 1 &&
          o.position.y === 2 &&
          o.position.z === 3 &&
          (found = true)
        ),
    );
    expect(found).toBe(true);
  });
});
