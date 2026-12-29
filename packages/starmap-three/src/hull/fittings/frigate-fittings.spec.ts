import { describe, expect, it } from "bun:test";

import { HullClasses } from "../hull-classes";
import { FittingMesh } from "./fitting-mesh";
import { FrigateFittings } from "./frigate-fittings";

const build = () => {
  const mesh = new FittingMesh();
  FrigateFittings.add(mesh);
  return mesh.build();
};

describe("FrigateFittings", () => {
  it("adds the frigate's armour, gear and bells within a stated limit of 30000 triangles, from finite numbers", () => {
    const geometry = build();
    const triangles = geometry.getAttribute("position").count / 3;
    expect(triangles).toBeGreaterThan(22000);
    expect(triangles).toBeLessThanOrEqual(30000);
    for (const attribute of Object.values(geometry.attributes))
      expect(
        Array.from(attribute.array as ArrayLike<number>).every(Number.isFinite),
      ).toBe(true);
  });

  it("stays on the hull: inside its length, give or take a plate, and near its skin", () => {
    const geometry = build();
    geometry.computeBoundingBox();
    const hull = HullClasses.bounds("agent");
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

  it("builds the same every time", () => {
    const [a, b] = [build(), build()];
    expect(Array.from(b.getAttribute("position").array)).toEqual(
      Array.from(a.getAttribute("position").array),
    );
  });
});
