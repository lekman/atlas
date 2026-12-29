import { describe, expect, it } from "bun:test";

import { HullClasses } from "../hull-classes";
import { CorvetteFittings } from "./corvette-fittings";
import { FittingMesh } from "./fitting-mesh";

const build = () => {
  const mesh = new FittingMesh();
  CorvetteFittings.add(mesh);
  return mesh.build();
};

describe("CorvetteFittings", () => {
  it("adds the corvette's armour, gear and bells within a stated limit of 16000 triangles, from finite numbers", () => {
    const geometry = build();
    const triangles = geometry.getAttribute("position").count / 3;
    expect(triangles).toBeGreaterThan(12000);
    expect(triangles).toBeLessThanOrEqual(16000);
    for (const attribute of Object.values(geometry.attributes))
      expect(
        Array.from(attribute.array as ArrayLike<number>).every(Number.isFinite),
      ).toBe(true);
  });

  it("stays on the hull: inside its length, give or take a plate, and near its skin", () => {
    const geometry = build();
    geometry.computeBoundingBox();
    const hull = HullClasses.bounds("script");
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
