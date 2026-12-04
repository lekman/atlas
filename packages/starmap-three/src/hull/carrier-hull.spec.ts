import { describe, expect, it } from "bun:test";

import { CarrierHull } from "./carrier-hull";
import { HullShapes } from "./hull-shape";

describe("CarrierHull", () => {
  const shape = HullShapes.of(CarrierHull.geometry());

  it("is the Anvil: about 630 metres, a flat deck wider than the hull", () => {
    expect(shape.length).toBeGreaterThan(CarrierHull.LENGTH);
    expect(shape.length).toBeLessThan(CarrierHull.LENGTH + 12);
    expect(shape.width).toBeGreaterThan(240);
    expect(shape.width).toBeGreaterThan(shape.height * 1.3);
  });

  it("is not a mirror image: the island stands to starboard", () => {
    expect(Math.abs(shape.balance)).toBeGreaterThan(0.005);
  });

  it("lights its canyon floors and island windows, and stays a small model", () => {
    expect(shape.lit).toBeGreaterThan(0);
    expect(shape.lit).toBeLessThan(0.25);
    expect(shape.triangles).toBeLessThan(4000);
  });
});
