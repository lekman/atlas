import { describe, expect, it } from "bun:test";

import { Box3, type BufferAttribute } from "three";

import { FittingBox } from "./fitting-box";
import { FittingMesh } from "./fitting-mesh";

const finite = (mesh: FittingMesh) => {
  const geometry = mesh.build();
  const position = geometry.getAttribute("position");
  const all = Object.values(geometry.attributes).every((a) =>
    Array.from(a.array as ArrayLike<number>).every(Number.isFinite),
  );
  return { triangles: position.count / 3, all, position };
};

describe("FittingBox", () => {
  it("builds a plain box as six faces", () => {
    const mesh = new FittingMesh();
    FittingBox.add(mesh, [1, 2, 3], [1, 1, 1]);
    expect(finite(mesh).triangles).toBe(12);
  });

  it("cuts every edge and corner of a bevelled box, and keeps its size", () => {
    const mesh = new FittingMesh();
    FittingBox.add(mesh, [1, 2, 3], [1, 2, 3], 0.25);
    const { triangles, all, position } = finite(mesh);
    expect(all).toBe(true);
    expect(triangles).toBe(12 + 6 * 8 + 8);
    const box = new Box3().setFromBufferAttribute(position as BufferAttribute);
    expect(box.min.toArray()).toEqual([0, 0, 0]);
    expect(box.max.toArray()).toEqual([2, 4, 6]);
  });

  it("never bevels more than the box has", () => {
    const mesh = new FittingMesh();
    FittingBox.add(mesh, [0, 0, 0], [0.1, 1, 1], 5);
    expect(finite(mesh).all).toBe(true);
  });
});
