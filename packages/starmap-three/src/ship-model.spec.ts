import { describe, expect, it } from "bun:test";
import { Mesh } from "three";

import { ShipModel } from "./ship-model";

describe("ShipModel", () => {
  it("builds an unseen hull for picking, with glow, plume, beacon and ring, all named for picking", () => {
    const parts = ShipModel.build("a", 1.3, "commander");
    let meshes = 0;
    parts.group.traverse((o) => {
      if (o instanceof Mesh) meshes++;
      expect(o.name).toBe("a");
    });
    expect(meshes).toBe(2);
    expect(parts.hull.visible).toBe(false);
    expect(parts.kind).toBe("commander");
    expect(parts.seed).toBeGreaterThanOrEqual(0);
    expect(parts.group.scale.x).toBe(1.3);
    expect(parts.ring.material.opacity).toBe(0);
  });
});
