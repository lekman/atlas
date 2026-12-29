import { describe, expect, it } from "bun:test";

import { FINISH } from "../hull-kit";
import { FittingMesh } from "./fitting-mesh";
import { FittingPlates, type Plating } from "./fitting-plates";
import type { Point } from "./points";

const finite = (mesh: FittingMesh) => {
  const geometry = mesh.build();
  const position = geometry.getAttribute("position");
  const all = Object.values(geometry.attributes).every((a) =>
    Array.from(a.array as ArrayLike<number>).every(Number.isFinite),
  );
  return { triangles: position.count / 3, all, position };
};

const FACE: readonly [Point, Point, Point, Point] = [
  [0, 0, 0],
  [0, 0, 40],
  [40, 0, 40],
  [40, 0, 0],
];
const PLATING: Plating = { cell: 5, lift: 0.5, gap: 0.4, bevel: 0.12, seed: 7 };
const plated = (plating: Plating) => {
  const mesh = new FittingMesh();
  FittingPlates.face(mesh, FACE, plating);
  return mesh;
};

describe("FittingPlates", () => {
  it("covers a face with bevelled plates that stand no higher than their lift", () => {
    const { triangles, all, position } = finite(plated(PLATING));
    expect(all).toBe(true);
    // 64 cells, some joined in twos and fours; each plate is a top, a bevel and a groove wall.
    expect(triangles).toBeGreaterThan(18 * 20);
    expect(triangles).toBeLessThanOrEqual(18 * 64);
    let top = 0;
    for (let i = 0; i < position.count; i++)
      top = Math.max(top, position.getY(i));
    expect(top).toBeGreaterThan(PLATING.lift * 0.7);
    expect(top).toBeLessThanOrEqual(PLATING.lift * 1.28 + 1e-6);
  });

  it("lays the same plates for the same seed, and others for another", () => {
    const first = Array.from(finite(plated(PLATING)).position.array);
    expect(Array.from(finite(plated(PLATING)).position.array)).toEqual(first);
    expect(
      Array.from(finite(plated({ ...PLATING, seed: 8 })).position.array),
    ).not.toEqual(first);
  });

  it("leaves a share of plates out, so the hull shows in a recess", () => {
    expect(finite(plated({ ...PLATING, bare: 0.5 })).triangles).toBeLessThan(
      finite(plated(PLATING)).triangles,
    );
  });

  it("marks the plates near an engine with soot and heat", () => {
    const soot = (plating: Plating) => {
      const mask = plated(plating).build().getAttribute("aMask");
      let count = 0;
      for (let i = 0; i < mask.count; i++)
        if (mask.getX(i) > FINISH.heat[0] - 0.02 && mask.getZ(i) > 0.1) count++;
      return count;
    };
    expect(soot({ ...PLATING, scorch: [10, 30] })).toBeGreaterThan(
      soot(PLATING),
    );
  });

  it("plates nothing on a face too small for a plate", () => {
    const mesh = new FittingMesh();
    FittingPlates.face(
      mesh,
      [
        [0, 0, 0],
        [0, 0, 0.5],
        [0.5, 0, 0.5],
        [0.5, 0, 0],
      ],
      PLATING,
    );
    expect(finite(mesh).triangles).toBe(0);
  });
});
