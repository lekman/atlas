import { describe, expect, it } from "bun:test";

import { Box3, type InstancedBufferAttribute } from "three";

import { SHIP_LENGTH } from "../ship-size";
import { ShipHull } from "./ship-hull";

const seed = (id: string) =>
  (
    ShipHull.make(id, "agent").hull.geometry.getAttribute(
      "aSeed",
    ) as InstancedBufferAttribute
  ).getX(0);

describe("ShipHull", () => {
  it("draws every class SHIP_LENGTH long and centred, so the group alone sets its size", () => {
    for (const kind of ["script", "agent", "commander"] as const) {
      const { hull, aft } = ShipHull.make("a", kind);
      hull.updateMatrixWorld();
      const box = new Box3().setFromObject(hull);
      expect(box.max.z - box.min.z).toBeCloseTo(SHIP_LENGTH, 3);
      expect(box.min.z).toBeCloseTo(aft, 3);
    }
  });

  it("gives the band the class's hull radius in metres", () => {
    const hull = ShipHull.make("a", "commander").hull;
    const radius = hull.geometry.getAttribute(
      "aHullR",
    ) as InstancedBufferAttribute;
    expect(radius.getX(0)).toBe(315);
  });

  it("seeds the armour from the ship's id, the same every time", () => {
    expect(seed("release")).toBe(seed("release"));
    expect(seed("release")).not.toBe(seed("schema"));
  });
});
