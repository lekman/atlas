import { describe, expect, it } from "bun:test";
import { FittingMesh } from "./fitting-mesh";
import { FittingParts } from "./fitting-parts";

const finite = (mesh: FittingMesh) => {
  const geometry = mesh.build();
  const position = geometry.getAttribute("position");
  const all = Object.values(geometry.attributes).every((a) =>
    Array.from(a.array as ArrayLike<number>).every(Number.isFinite),
  );
  return { triangles: position.count / 3, all, position };
};

const PARTS: Record<string, (mesh: FittingMesh) => void> = {
  turret: (mesh) => FittingParts.turret(mesh, 6, 3),
  mast: (mesh) => FittingParts.mast(mesh, 12),
  dish: (mesh) => FittingParts.dish(mesh, 3),
};

describe("FittingParts", () => {
  it("builds each part from finite numbers, standing on its plane and never under it", () => {
    for (const [name, part] of Object.entries(PARTS)) {
      const mesh = new FittingMesh();
      part(mesh);
      const { triangles, all, position } = finite(mesh);
      expect(all).toBe(true);
      expect(triangles).toBeGreaterThan(name === "lamp" ? 10 : 20);
      let low = Number.POSITIVE_INFINITY;
      for (let i = 0; i < position.count; i++)
        low = Math.min(low, position.getY(i));
      expect(low).toBeGreaterThanOrEqual(-1e-6);
    }
  });

  it("keeps every part small: a fixture is hundreds of triangles, not thousands", () => {
    for (const part of Object.values(PARTS)) {
      const mesh = new FittingMesh();
      part(mesh);
      expect(finite(mesh).triangles).toBeLessThan(900);
    }
  });

  it("builds the same part every time", () => {
    for (const part of Object.values(PARTS)) {
      const [a, b] = [new FittingMesh(), new FittingMesh()];
      part(a);
      part(b);
      expect(Array.from(finite(a).position.array)).toEqual(
        Array.from(finite(b).position.array),
      );
    }
  });
});
