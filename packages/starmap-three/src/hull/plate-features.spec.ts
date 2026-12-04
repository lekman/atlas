import { describe, expect, it } from "bun:test";

import { PlateFeatures } from "./plate-features";
import type { Plate } from "./plating";

const plate: Plate = {
  x0: 0,
  y0: 0,
  x1: 0.5,
  y1: 0.25,
  edges: [0, 3, 0, 3],
  id: 0.5,
};
const texel = 1 / 256;
const at = (x: number, y: number) => ({
  to: [x - plate.x0, plate.x1 - x, y - plate.y0, plate.y1 - y] as const,
  texel,
});

describe("PlateFeatures", () => {
  it("draws a seam at the plate's edge and none in its middle", () => {
    expect(PlateFeatures.seam(plate, at(0.001, 0.12))).toBe(1);
    expect(PlateFeatures.seam(plate, at(0.25, 0.12))).toBe(0);
  });

  it("draws the tile border's seam wider than a deep cut's", () => {
    const border = PlateFeatures.seam(plate, at(0.0075, 0.12));
    const deep = PlateFeatures.seam(plate, at(0.5 - 0.0075, 0.12));
    expect(border).toBeGreaterThan(deep);
  });

  it("puts bolts in a row inset from the edge, a whole number to the edge", () => {
    expect(
      PlateFeatures.bolts(plate, at(0.02, (0.25 / 8) * 3.5)),
    ).toBeGreaterThan(0.9);
    expect(PlateFeatures.bolts(plate, at(0.1, 0.12))).toBe(0);
    expect(PlateFeatures.edge(at(0.1, 0.03))).toBeCloseTo(0.03);
  });
});
