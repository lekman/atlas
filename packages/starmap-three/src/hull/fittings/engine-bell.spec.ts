import { describe, expect, it } from "bun:test";

import { FINISH } from "../hull-kit";
import { EngineBell } from "./engine-bell";
import { FittingMesh } from "./fitting-mesh";

const finite = (mesh: FittingMesh) => {
  const geometry = mesh.build();
  const position = geometry.getAttribute("position");
  const all = Object.values(geometry.attributes).every((a) =>
    Array.from(a.array as ArrayLike<number>).every(Number.isFinite),
  );
  return { triangles: position.count / 3, all, position };
};

describe("EngineBell", () => {
  it("builds a bell no wider than its lip and no longer than its length, from finite numbers", () => {
    const mesh = new FittingMesh();
    EngineBell.add(mesh, 3, 4);
    const { triangles, all, position } = finite(mesh);
    expect(all).toBe(true);
    for (let i = 0; i < position.count; i++) {
      expect(
        Math.hypot(position.getX(i), position.getY(i)),
      ).toBeLessThanOrEqual(3 * 1.08);
      expect(position.getZ(i)).toBeLessThanOrEqual(4 + 1e-6);
      expect(position.getZ(i)).toBeGreaterThanOrEqual(-4 * 0.03);
    }
    // A bell is the same cost at any size: a stated limit of 1,500 triangles.
    expect(triangles).toBeGreaterThan(700);
    expect(triangles).toBeLessThanOrEqual(1500);
  });

  it("has an inner structure: a glowing core and injectors, in the drive's finish", () => {
    const mesh = new FittingMesh();
    EngineBell.add(mesh, 3, 4);
    const mask = mesh.build().getAttribute("aMask");
    let glowing = 0;
    for (let i = 0; i < mask.count; i++)
      if (mask.getY(i) > FINISH.drive[1] - 0.02) glowing++;
    expect(glowing).toBeGreaterThan(60);
  });
});
