// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { OreShape } from "./ore-shape";

/** How far the farthest corner of any piece is from the rock's middle. */
const reach = (form: "metal" | "crystal") =>
  Math.max(
    ...OreShape.pieces(form, 5).map((piece) => {
      piece.computeBoundingSphere();
      const { center, radius } = piece.boundingSphere!;
      return center.length() + radius;
    }),
  );

describe("OreShape", () => {
  it("puts clusters of nuggets or crystals on a rock, the same for a seed", () => {
    expect(OreShape.pieces("metal", 5)).toHaveLength(28);
    expect(OreShape.pieces("crystal", 5)).toHaveLength(42);
    const corners = () =>
      Array.from(OreShape.pieces("crystal", 5)[3]!.attributes.position!.array);
    expect(corners()).toEqual(corners());
  });

  it("stands crystals farther out than nuggets", () => {
    expect(reach("crystal")).toBeGreaterThan(reach("metal") + 0.2);
    expect(reach("crystal")).toBeLessThan(2.4);
  });
});
