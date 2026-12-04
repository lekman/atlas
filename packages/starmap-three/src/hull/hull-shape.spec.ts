import { describe, expect, it } from "bun:test";

import { HullKit } from "./hull-kit";
import { HullShapes } from "./hull-shape";

describe("HullShapes", () => {
  it("measures a hull's size, triangles, lit share and balance", () => {
    const shape = HullShapes.of(
      new HullKit()
        .box([2, 0, 0], [1, 1, 3], "plate", 1)
        .box([2, 0, 4], [1, 1, 1], "window", 1)
        .build(),
    );
    expect(shape.length).toBeCloseTo(8);
    expect(shape.width).toBeCloseTo(2);
    expect(shape.height).toBeCloseTo(2);
    expect(shape.triangles).toBe(24);
    expect(shape.lit).toBeCloseTo(0.5);
    expect(shape.balance).toBeCloseTo(1);
  });
});
