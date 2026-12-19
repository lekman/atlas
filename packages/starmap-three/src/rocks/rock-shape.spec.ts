// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { RockShape } from "./rock-shape";

describe("RockShape", () => {
  const radii = (seed: number) => {
    const at = RockShape.geometry(seed, 4).attributes.position!;
    return Array.from({ length: at.count }, (_, i) =>
      Math.hypot(at.getX(i), at.getY(i), at.getZ(i)),
    );
  };

  it("is lumpy, near its size, and the same for a seed", () => {
    for (const seed of [1.3, 5, 8.7, 12.4]) {
      const all = radii(seed);
      expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.15);
      expect(Math.max(...all)).toBeLessThan(1.4);
      expect(Math.min(...all)).toBeGreaterThan(0.5);
    }
    expect(radii(3)).toEqual(radii(3));
    expect(radii(3)).not.toEqual(radii(4));
  });

  it("shares corners between its faces, so they shade as one surface", () => {
    const shape = RockShape.geometry(3, 4);
    expect(shape.index!.count).toBeGreaterThan(
      shape.attributes.position!.count * 5,
    );
  });
});
