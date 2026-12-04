import { describe, expect, it } from "bun:test";

import { Box3 } from "three";

import { SHIP_LENGTH } from "../ship-size";
import { ShipHull } from "./ship-hull";

describe("ShipHull", () => {
  it("places every class SHIP_LENGTH long and centred, so the group alone sets its size", () => {
    for (const kind of ["script", "agent", "commander"] as const) {
      const { hull, aft } = ShipHull.make("a", kind);
      hull.updateMatrixWorld();
      const box = new Box3().setFromObject(hull);
      expect(box.max.z - box.min.z).toBeCloseTo(SHIP_LENGTH, 3);
      expect(box.min.z).toBeCloseTo(aft, 3);
    }
  });

  it("is unseen, and shares its box with every ship of its class", () => {
    const one = ShipHull.make("a", "agent").hull;
    const two = ShipHull.make("b", "agent").hull;
    expect(one.visible).toBe(false);
    expect(one.geometry).toBe(two.geometry);
    expect(one.geometry.userData.shared).toBe(true);
  });

  it("seeds the armour from the ship's id, the same every time", () => {
    const seed = (id: string) => ShipHull.make(id, "agent").seed;
    expect(seed("release")).toBe(seed("release"));
    expect(seed("release")).not.toBe(seed("schema"));
  });
});
