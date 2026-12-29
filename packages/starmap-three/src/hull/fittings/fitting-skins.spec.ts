import { describe, expect, it } from "bun:test";

import { ARMOUR, STATIONS } from "../carrier-hull";
import { FittingMesh } from "./fitting-mesh";
import type { Plating } from "./fitting-plates";
import { FittingSkins } from "./fitting-skins";

const finite = (mesh: FittingMesh) => {
  const geometry = mesh.build();
  const position = geometry.getAttribute("position");
  const all = Object.values(geometry.attributes).every((a) =>
    Array.from(a.array as ArrayLike<number>).every(Number.isFinite),
  );
  return { triangles: position.count / 3, all, position };
};

const PLATING: Plating = { cell: 14, lift: 1, gap: 1, bevel: 0.3, seed: 3 };

describe("FittingSkins", () => {
  it("plates a lofted hull from its own stations and profile, within a lift of its skin", () => {
    const mesh = new FittingMesh();
    FittingSkins.loft(mesh, STATIONS, ARMOUR, PLATING);
    const { triangles, all, position } = finite(mesh);
    expect(all).toBe(true);
    expect(triangles).toBeGreaterThan(2000);
    const widest = Math.max(...STATIONS.map((s) => s.w));
    for (let i = 0; i < position.count; i++)
      expect(Math.abs(position.getX(i))).toBeLessThanOrEqual(
        widest + PLATING.lift * 1.3,
      );
  });

  it("plates round a tube, and only the faces of a box it is asked for", () => {
    const tube = new FittingMesh();
    FittingSkins.tube(tube, [0, 0], [0, 20], [5, 6], 12, {
      ...PLATING,
      cell: 3,
      gap: 0.4,
    });
    expect(finite(tube).all).toBe(true);
    expect(finite(tube).triangles).toBeGreaterThan(100);
    const one = new FittingMesh();
    FittingSkins.box(one, [0, 0, 0], [20, 20, 20], ["x+"], PLATING);
    const two = new FittingMesh();
    FittingSkins.box(two, [0, 0, 0], [20, 20, 20], ["x+", "y-"], PLATING);
    expect(finite(two).triangles).toBeGreaterThan(finite(one).triangles);
    const { position } = finite(one);
    for (let i = 0; i < position.count; i++)
      expect(position.getX(i)).toBeGreaterThanOrEqual(20 - 1e-6);
  });
});
