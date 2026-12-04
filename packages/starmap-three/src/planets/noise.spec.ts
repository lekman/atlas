import { describe, expect, it } from "bun:test";

import { Noise } from "./noise";

describe("Noise", () => {
  it("is the same for a seed, stays between 0 and 1, and is smooth", () => {
    const a = Noise.field(7);
    const b = Noise.field(7);
    for (let i = 0; i < 200; i++) {
      const v = a(i * 0.13, i * 0.07, i * 0.29);
      expect(v).toBe(b(i * 0.13, i * 0.07, i * 0.29));
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      expect(
        Math.abs(a(i * 0.13 + 0.001, i * 0.07, i * 0.29) - v),
      ).toBeLessThan(0.05);
    }
    expect(Noise.field(8)(0.5, 0.5, 0.5)).not.toBe(a(0.5, 0.5, 0.5));
  });

  it("mixes colours and reads ramps", () => {
    expect(Noise.rgb(0x102030)).toEqual([16, 32, 48]);
    expect(Noise.mix([0, 0, 0], [100, 200, 50], 0.5)).toEqual([50, 100, 25]);
    const stops = [
      [0.2, 0x000000],
      [0.6, 0x646464],
    ] as const;
    expect(Noise.ramp(stops, 0)).toEqual([0, 0, 0]);
    expect(Noise.ramp(stops, 0.4).map(Math.round)).toEqual([50, 50, 50]);
    expect(Noise.ramp(stops, 1)).toEqual([100, 100, 100]);
  });
});
