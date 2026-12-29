import { describe, expect, it } from "bun:test";

import { FINISH } from "../hull-kit";
import { EngineThroat } from "./engine-throat";
import { FittingMesh } from "./fitting-mesh";

const finite = (mesh: FittingMesh) => {
  const geometry = mesh.build();
  const position = geometry.getAttribute("position");
  const all = Object.values(geometry.attributes).every((a) =>
    Array.from(a.array as ArrayLike<number>).every(Number.isFinite),
  );
  return { triangles: position.count / 3, all, position };
};

describe("EngineThroat", () => {
  it("faces a ring out of the engine, and into it when asked", () => {
    for (const [back, facing] of [
      [false, 1],
      [true, -1],
    ] as const) {
      const mesh = new FittingMesh();
      EngineThroat.ring(mesh, 2, 1, 3, back);
      const normal = mesh.build().getAttribute("normal");
      expect(finite(mesh).triangles).toBe(48);
      for (let i = 0; i < normal.count; i++)
        expect(normal.getZ(i)).toBeCloseTo(facing, 3);
    }
  });

  it("lines a bell with a wall that faces inward, glowing at the throat and sooted at the lip", () => {
    const mesh = new FittingMesh();
    EngineThroat.liner(mesh, (t) => 2 + t, 6);
    const geometry = mesh.build();
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const mask = geometry.getAttribute("aMask");
    let throat = 0;
    let lip = 0;
    for (let i = 0; i < position.count; i++) {
      const inward =
        position.getX(i) * normal.getX(i) + position.getY(i) * normal.getY(i);
      expect(inward).toBeLessThan(0);
      if (position.getZ(i) < 0.5) throat = Math.max(throat, mask.getY(i));
      if (position.getZ(i) > 5.5) lip = Math.max(lip, mask.getY(i));
    }
    expect(throat).toBeCloseTo(FINISH.ember[1], 2);
    expect(lip).toBe(0);
  });

  it("fills the throat with a core, a ring of injectors and vanes, all inside the bell", () => {
    const mesh = new FittingMesh();
    EngineThroat.add(mesh, 10, 12);
    const { triangles, all, position } = finite(mesh);
    expect(all).toBe(true);
    expect(triangles).toBeGreaterThan(250);
    expect(triangles).toBeLessThan(700);
    for (let i = 0; i < position.count; i++) {
      expect(
        Math.hypot(position.getX(i), position.getY(i)),
      ).toBeLessThanOrEqual(10 * 0.63);
      expect(position.getZ(i)).toBeGreaterThan(0);
      expect(position.getZ(i)).toBeLessThan(12 * 0.31);
    }
  });
});
