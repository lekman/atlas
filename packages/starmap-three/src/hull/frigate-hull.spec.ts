import { describe, expect, it } from "bun:test";

import { FrigateHull } from "./frigate-hull";
import { HullShapes } from "./hull-shape";

describe("FrigateHull", () => {
  const shape = HullShapes.of(FrigateHull.geometry());

  it("is the Ion frigate: 108 metres of gun, long and narrow", () => {
    expect(shape.length).toBeGreaterThan(FrigateHull.LENGTH - 1);
    expect(shape.length).toBeLessThan(FrigateHull.LENGTH + 2);
    expect(shape.length).toBeGreaterThan(shape.width * 3);
  });

  it("is not a mirror image: the bridge sits to starboard and a sponson to port", () => {
    expect(Math.abs(shape.balance)).toBeGreaterThan(0.005);
  });

  it("glows only at its windows and drives, and stays a small model", () => {
    expect(shape.lit).toBeGreaterThan(0);
    expect(shape.lit).toBeLessThan(0.2);
    expect(shape.triangles).toBeLessThan(4000);
  });
});
