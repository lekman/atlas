import { describe, expect, it } from "bun:test";
import { Mesh } from "three";

import { HullMaterial } from "./hull/hull-material";

import { ShipModel } from "./ship-model";

describe("ShipModel", () => {
  it("builds one hull in the shared hull material, with glow, plume, beacon and ring, all named for picking", () => {
    const parts = ShipModel.build("a", 1.3);
    let meshes = 0;
    parts.group.traverse((o) => {
      if (o instanceof Mesh) meshes++;
      expect(o.name).toBe("a");
    });
    expect(meshes).toBe(2);
    expect(parts.hull.count).toBe(1);
    expect(parts.hull.material).toBe(HullMaterial.shared());
    expect(parts.group.scale.x).toBe(1.3);
    expect(parts.ring.material.opacity).toBe(0);
  });
});
