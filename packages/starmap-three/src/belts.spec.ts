import { describe, expect, it } from "bun:test";
import { Matrix4, Vector3 } from "three";

import { Belts } from "./belts";

const radiusOf = (field: ReturnType<typeof Belts.belt>, i: number) => {
  const m = new Matrix4();
  field.getMatrixAt(i, m);
  const p = new Vector3().setFromMatrixPosition(m);
  return Math.hypot(p.x, p.z);
};

describe("Belts", () => {
  it("lays 1,100 belt rocks between the edges, and 120 rubble rocks around a planet", () => {
    const belt = Belts.belt(330, 385, 7);
    expect(belt.count).toBe(1100);
    for (let i = 0; i < belt.count; i += 50) {
      expect(radiusOf(belt, i)).toBeGreaterThanOrEqual(330);
      expect(radiusOf(belt, i)).toBeLessThanOrEqual(385);
    }
    expect(Belts.rubble(10, 3).count).toBe(120);
  });
});
