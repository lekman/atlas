import { describe, expect, it } from "bun:test";

import { Starfield } from "./starfield";

describe("Starfield", () => {
  it("puts every point on the shell, each with a dim colour under the bloom threshold", () => {
    const points = Starfield.build(400, 1000);
    const position = points.geometry.getAttribute("position");
    const colour = points.geometry.getAttribute("color");
    expect(position.count).toBe(400);
    for (let i = 0; i < position.count; i++) {
      expect(
        Math.hypot(position.getX(i), position.getY(i), position.getZ(i)),
      ).toBeCloseTo(1000, 3);
      expect(
        Math.max(colour.getX(i), colour.getY(i), colour.getZ(i)),
      ).toBeLessThan(0.62);
    }
  });
});
