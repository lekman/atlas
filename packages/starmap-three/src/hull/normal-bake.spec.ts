// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { NormalBake } from "./normal-bake";

describe("NormalBake", () => {
  it("points straight out on a flat tile", () => {
    const out = NormalBake.run(new Float32Array(16), 4);
    for (let i = 0; i < 16; i++)
      expect([...out.slice(i * 4, i * 4 + 4)]).toEqual([128, 128, 255, 255]);
  });

  it("leans away from a slope and wraps at the tile's edge", () => {
    const size = 8;
    const height = new Float32Array(size * size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        height[y * size + x] = Math.sin((x / size) * Math.PI * 2) * 0.01;
    const out = NormalBake.run(height, size);
    // Rising at x = 0, so the normal leans toward -x; the left neighbour is read across the edge.
    expect(out[0]!).toBeLessThan(128);
    // Falling at the middle, so it leans toward +x.
    expect(out[(size / 2) * 4]!).toBeGreaterThan(128);
    expect(out[1]!).toBe(128);
  });
});
