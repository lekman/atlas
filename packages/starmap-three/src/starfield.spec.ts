import { describe, expect, it } from "bun:test";

import { Starfield } from "./starfield";

describe("Starfield", () => {
  it("puts every point on the shell", () => {
    const points = Starfield.build(200, 1000);
    const position = points.geometry.getAttribute("position");
    expect(position.count).toBe(200);
    for (let i = 0; i < position.count; i++)
      expect(
        Math.hypot(position.getX(i), position.getY(i), position.getZ(i)),
      ).toBeCloseTo(1000, 3);
  });
});
