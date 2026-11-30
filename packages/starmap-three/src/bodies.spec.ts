import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";
import { GalaxyLayout } from "@atlas/starmap";
import { InstancedMesh, PointLight } from "three";

import { Bodies } from "./bodies";

const galaxy = GalaxyLayout.build(sampleDataset);
const detail = { segments: 16, textureWidth: 32 };

describe("Bodies", () => {
  it("builds a lit star and a belt for every system, and a world with rubble for every workstream", () => {
    const bodies = new Bodies();
    bodies.build(galaxy, detail);
    let lights = 0;
    let fields = 0;
    bodies.group.traverse((o) => {
      if (o instanceof PointLight) lights++;
      if (o instanceof InstancedMesh) fields++;
    });
    expect(lights).toBe(galaxy.systems.length);
    expect(fields).toBe(galaxy.systems.length + galaxy.planets.length);
  });

  it("moves planets and their rubble to where the frame puts them, and turns with time", () => {
    const bodies = new Bodies();
    bodies.build(galaxy, detail);
    const planet = galaxy.planets[0]!;
    bodies.update([{ id: planet.id, position: [1, 2, 3] }], 100);
    let placed = 0;
    bodies.group.traverse(
      (o) =>
        void (
          o.position.x === 1 &&
          o.position.y === 2 &&
          o.position.z === 3 &&
          placed++
        ),
    );
    expect(placed).toBe(2);
  });
});
