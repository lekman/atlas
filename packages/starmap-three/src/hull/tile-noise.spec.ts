import { describe, expect, it } from "bun:test";

import { TileNoise } from "./tile-noise";

describe("TileNoise", () => {
  it("stays between 0 and 1 and is the same for the same seed", () => {
    for (let i = 0; i < 200; i++) {
      const x = i * 0.137;
      const y = i * 0.071;
      const v = TileNoise.fbm(x, y, 4, 4, 7);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      expect(TileNoise.fbm(x, y, 4, 4, 7)).toBe(v);
    }
    expect(TileNoise.fbm(0.3, 0.4, 4, 4, 7)).not.toBe(
      TileNoise.fbm(0.3, 0.4, 4, 4, 8),
    );
  });

  it("repeats across the tile's edge, so a texture made from it has no seam", () => {
    for (const y of [0.1, 0.5, 0.93]) {
      expect(TileNoise.fbm(0, y, 4, 3, 1)).toBeCloseTo(
        TileNoise.fbm(1, y, 4, 3, 1),
        10,
      );
      expect(TileNoise.fbm(y, 0, 4, 3, 1)).toBeCloseTo(
        TileNoise.fbm(y, 1, 4, 3, 1),
        10,
      );
    }
  });

  it("gives one hash for every point in a cell", () => {
    expect(TileNoise.hash(3.1, 4.9, 2)).toBe(TileNoise.hash(3.8, 4.2, 2));
    expect(TileNoise.hash(3.1, 4.9, 2)).not.toBe(TileNoise.hash(4.1, 4.9, 2));
  });
});
