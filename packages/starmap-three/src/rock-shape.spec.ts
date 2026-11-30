import { describe, expect, it } from "bun:test";

import { RockShape } from "./rock-shape";

describe("RockShape", () => {
  it("is lumpy, and the same for a seed", () => {
    const a = RockShape.geometry(3, 1).attributes.position!;
    const b = RockShape.geometry(3, 1).attributes.position!;
    const radii = Array.from({ length: a.count }, (_, i) =>
      Math.hypot(a.getX(i), a.getY(i), a.getZ(i)),
    );
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(0.1);
    expect(Array.from(a.array)).toEqual(Array.from(b.array));
  });
});
