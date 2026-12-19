// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { DESIGNS, PLANET_COLOURS, type PlanetPlace } from "@atlas/starmap";
import { Mesh } from "three";

import { Worlds } from "./worlds";

const planet = (design: PlanetPlace["design"]): PlanetPlace => ({
  id: `p-${design}`,
  systemId: "s",
  name: design,
  design,
  seed: 9,
  radius: 10,
  orbit: 200,
  phase: 0,
  speed: 0.001,
});

describe("Worlds", () => {
  it("builds every design, and each turns with time", () => {
    for (const design of DESIGNS) {
      const built = Worlds.build(planet(design), PLANET_COLOURS, {
        segments: 16,
        textureWidth: 32,
      });
      let meshes = 0;
      built.group.traverse((o) => void (o instanceof Mesh && meshes++));
      expect(meshes).toBeGreaterThan(0);
      const turns = () => {
        let sum = 0;
        built.group.traverse((o) => void (sum += o.rotation.y));
        return sum;
      };
      const before = turns();
      built.spin(100);
      expect(turns()).not.toBe(before);
    }
  });
});
