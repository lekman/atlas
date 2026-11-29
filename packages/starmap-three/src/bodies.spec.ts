import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";
import { GalaxyLayout } from "@atlas/starmap";
import { Mesh } from "three";

import { Bodies } from "./bodies";

const galaxy = GalaxyLayout.build(sampleDataset);

describe("Bodies", () => {
  it("builds a star for every system and a planet for every workstream", () => {
    const bodies = new Bodies();
    bodies.build(galaxy, 16);
    const named = bodies.group.children.filter(
      (c) => c instanceof Mesh && c.name,
    );
    expect(named.map((m) => m.name).sort()).toEqual(
      galaxy.planets.map((p) => p.id).sort(),
    );
  });

  it("moves planets to where the frame puts them", () => {
    const bodies = new Bodies();
    bodies.build(galaxy, 16);
    const planet = galaxy.planets[0]!;
    bodies.update([{ id: planet.id, position: [1, 2, 3] }]);
    const mesh = bodies.group.children.find((c) => c.name === planet.id)!;
    expect(mesh.position.toArray()).toEqual([1, 2, 3]);
  });
});
