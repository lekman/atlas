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
    expect(triangles).toBe(12 + 12 * 2 + 8);
    const box = new Box3().setFromBufferAttribute(position as BufferAttribute);
    expect(box.min.toArray()).toEqual([0, 0, 0]);
    expect(box.max.toArray()).toEqual([2, 4, 6]);
  });

  it("closes a bevelled box: every edge meets one other triangle, wound the other way", () => {
    const mesh = new FittingMesh();
    FittingBox.add(mesh, [1, 2, 3], [1, 2, 3], 0.25);
    const { position } = finite(mesh);
    const key = (n: number) =>
      [position.getX(n), position.getY(n), position.getZ(n)]
        .map((value) => value.toFixed(4))
        .join(",");
    const edges = new Map<string, number>();
    for (let n = 0; n < position.count; n += 3)
      for (const [from, to] of [
        [n, n + 1],
        [n + 1, n + 2],
        [n + 2, n],
      ] as const) {
        const edge = `${key(from)}>${key(to)}`;
        edges.set(edge, (edges.get(edge) ?? 0) + 1);
      }
    for (const [edge, count] of edges) {
      const [from, to] = edge.split(">");
      expect(count).toBe(1);
      expect(edges.get(`${to}>${from}`)).toBe(1);
    }
  });

  it("never bevels more than the box has", () => {
    const mesh = new FittingMesh();
    FittingBox.add(mesh, [0, 0, 0], [0.1, 1, 1], 5);
    expect(finite(mesh).all).toBe(true);
  });
});
