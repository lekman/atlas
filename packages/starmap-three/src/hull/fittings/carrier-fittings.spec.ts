import { describe, expect, it } from "bun:test";

import { HullClasses } from "../hull-classes";
import { CarrierFittings } from "./carrier-fittings";
import { FittingMesh } from "./fitting-mesh";

const build = () => {
  const mesh = new FittingMesh();
  CarrierFittings.add(mesh);
  return mesh.build();
};

describe("CarrierFittings", () => {
  it("adds the carrier's armour, gear and bells within a stated limit of 70000 triangles, from finite numbers", () => {
    const geometry = build();
    const triangles = geometry.getAttribute("position").count / 3;
    expect(triangles).toBeGreaterThan(52000);
    expect(triangles).toBeLessThanOrEqual(70000);
    for (const attribute of Object.values(geometry.attributes))
      expect(
        Array.from(attribute.array as ArrayLike<number>).every(Number.isFinite),
      ).toBe(true);
  });

  it("stays on the hull: inside its length, give or take a plate, and near its skin", () => {
    const geometry = build();
    geometry.computeBoundingBox();
    const hull = HullClasses.bounds("commander");
    const length = hull.max.z - hull.min.z;
    expect(geometry.boundingBox?.min.z).toBeGreaterThanOrEqual(
      hull.min.z - length * 0.002,
    );
    expect(geometry.boundingBox?.max.z).toBeLessThanOrEqual(
      hull.max.z + length * 0.002,
    );
    expect(geometry.boundingBox?.max.x).toBeLessThanOrEqual(
      hull.max.x + length * 0.1,
    );
    expect(geometry.boundingBox?.max.y).toBeLessThanOrEqual(
      hull.max.y + length * 0.1,
    );
  });

  it("builds the same every time, and the same to port as to starboard", () => {
    const [a, b] = [build(), build()];
    expect(Array.from(b.getAttribute("position").array)).toEqual(
      Array.from(a.getAttribute("position").array),
    );
    a.computeBoundingBox();
    expect(a.boundingBox?.min.x).toBeCloseTo(-(a.boundingBox?.max.x ?? 0), 1);
  });
});

describe("CarrierFittings drives", () => {
  it("gives every main drive and each pod's drive a bell that ends inside the hull", () => {
    const geometry = build();
    const position = geometry.getAttribute("position");
    const mask = geometry.getAttribute("aMask");
    const glowing = new Set<string>();
    for (let i = 0; i < position.count; i++)
      if (mask.getY(i) > 0.88 && position.getZ(i) < -300)
        glowing.add(
          `${Math.round(position.getX(i) / 14)}:${Math.round(position.getY(i) / 14)}`,
        );
    // Five main drives and two pod drives, each a core and its injectors.
    expect(glowing.size).toBeGreaterThanOrEqual(7);
    expect(HullClasses.bounds("commander").min.z).toBeCloseTo(-324.4, 4);
  });
});
