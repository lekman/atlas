import { describe, expect, it } from "bun:test";
import { Mesh } from "three";

import { ShipModel } from "./ship-model";

describe("ShipModel", () => {
  it("builds the hull, nose, bell, band and pods, with glow, plume, beacon and ring, all named for picking", () => {
    const parts = ShipModel.build("a", 1.3);
    let meshes = 0;
    parts.group.traverse((o) => {
      if (o instanceof Mesh) meshes++;
      expect(o.name).toBe("a");
    });
    expect(meshes).toBe(7);
    expect(parts.group.scale.x).toBe(1.3);
    expect(parts.ring.material.opacity).toBe(0);
  });
});
