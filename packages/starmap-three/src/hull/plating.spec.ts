import { describe, expect, it } from "bun:test";

import { Seeded } from "../random";
import { Plating } from "./plating";

const shape = { depth: 6, smallest: 1 / 16, snap: 1 / 128 };

describe("Plating", () => {
  it("covers the tile exactly once with plates no smaller than the smallest edge", () => {
    const plates = Plating.layout(new Seeded(5), shape);
    const area = plates.reduce(
      (sum, p) => sum + (p.x1 - p.x0) * (p.y1 - p.y0),
      0,
    );
    expect(area).toBeCloseTo(1, 10);
    expect(plates.length).toBeGreaterThan(8);
    for (const p of plates) {
      expect(p.x1 - p.x0).toBeGreaterThanOrEqual(shape.smallest - 1e-9);
      expect(p.y1 - p.y0).toBeGreaterThanOrEqual(shape.smallest - 1e-9);
    }
  });

  it("snaps every seam to the grid and marks the tile's border as the first level", () => {
    for (const p of Plating.layout(new Seeded(9), shape)) {
      for (const edge of [p.x0, p.x1, p.y0, p.y1])
        expect(Math.abs(edge * 128 - Math.round(edge * 128))).toBeLessThan(
          1e-9,
        );
      if (p.x0 === 0) expect(p.edges[0]).toBe(0);
      if (p.y1 === 1) expect(p.edges[3]).toBe(0);
    }
  });

  it("lays out the same tile for the same seed", () => {
    expect(Plating.layout(new Seeded(3), shape)).toEqual(
      Plating.layout(new Seeded(3), shape),
    );
  });
});
