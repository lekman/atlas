import { describe, expect, it } from "bun:test";

import { Box3, type BufferAttribute } from "three";

import { FittingMesh } from "./fitting-mesh";
import { FittingShapes } from "./fitting-shapes";

const finite = (mesh: FittingMesh) => {
  const geometry = mesh.build();
  const position = geometry.getAttribute("position");
  const all = Object.values(geometry.attributes).every((a) =>
    Array.from(a.array as ArrayLike<number>).every(Number.isFinite),
  );
  return { triangles: position.count / 3, all, position };
};

describe("FittingShapes", () => {
  it("builds a block with a bevelled top inside its footprint and height", () => {
    const mesh = new FittingMesh();
    FittingShapes.block(mesh, [0, 0], [2, 3], [0, 1], 0.2);
    const { triangles, all, position } = finite(mesh);
    expect(all).toBe(true);
    expect(triangles).toBeGreaterThanOrEqual(18);
    const box = new Box3().setFromBufferAttribute(position as BufferAttribute);
    expect(box.min.toArray().map((v) => +v.toFixed(6))).toEqual([-2, 0, -3]);
    expect(box.max.toArray().map((v) => +v.toFixed(6))).toEqual([2, 1, 3]);
  });

  it("joins two rings of points with a band of quads", () => {
    const mesh = new FittingMesh();
    const ring = (y: number, r: number) =>
      [0, 1, 2, 3].map(
        (k) => [Math.cos(k * 1.5708) * r, y, Math.sin(k * 1.5708) * r] as const,
      );
    FittingShapes.skirt(mesh, ring(1, 1), ring(0, 2));
    expect(finite(mesh).triangles).toBe(8);
  });

  it("builds a tube with the sides asked for, capped where asked, facing in when asked", () => {
    const open = new FittingMesh();
    FittingShapes.tube(open, [0, 0, 0], [0, 0, 4], [1, 2], 8);
    expect(finite(open).triangles).toBe(16);
    const capped = new FittingMesh();
    FittingShapes.tube(capped, [0, 0, 0], [0, 0, 4], [1, 2], 8, {
      caps: "both",
    });
    expect(finite(capped).triangles).toBe(32);
    const inside = new FittingMesh();
    FittingShapes.tube(inside, [0, 0, 0], [0, 0, 4], [1, 1], 8, {
      inside: true,
    });
    const { position } = finite(inside);
    const normal = inside.build().getAttribute("normal");
    const toward =
      position.getX(0) * normal.getX(0) + position.getY(0) * normal.getY(0);
    expect(toward).toBeLessThan(0);
    expect(finite(inside).all).toBe(true);
  });
});
