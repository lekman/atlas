import { describe, expect, it } from "bun:test";

import { CorvetteHull } from "./corvette-hull";
import { HullShapes } from "./hull-shape";

describe("CorvetteHull", () => {
  const shape = HullShapes.of(CorvetteHull.geometry());

  it("is the Hammer: 44 metres, its sponsons wider than its hull is tall", () => {
    expect(shape.length).toBeCloseTo(CorvetteHull.LENGTH, 0);
    expect(shape.width).toBeGreaterThan(13);
    expect(shape.width).toBeGreaterThan(shape.height * 2);
  });

  it("is mirror-symmetric, with a canopy and two drives that glow", () => {
    expect(Math.abs(shape.balance)).toBeLessThan(0.02);
    expect(shape.lit).toBeGreaterThan(0);
    expect(shape.lit).toBeLessThan(0.2);
  });

  it("stays a small model", () => {
    expect(shape.triangles).toBeLessThan(2000);
  });
});
