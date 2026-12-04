import { describe, expect, it } from "bun:test";

import { ColourMath } from "./colour-math";

describe("ColourMath", () => {
  it("turns sRGB into linear light and back", () => {
    for (const c of [0, 0.02, 0.2, 0.5, 1])
      expect(ColourMath.srgb(ColourMath.linear(c))).toBeCloseTo(c, 6);
    expect(ColourMath.fromHex("#ffffff")).toEqual([1, 1, 1]);
  });

  it("reads hue, saturation and value as the screen shows them", () => {
    const amber = ColourMath.hsv(ColourMath.fromHex("#ffb340"));
    expect(amber.hue).toBeCloseTo(36.1, 1);
    expect(amber.saturation).toBeCloseTo(0.749, 2);
    expect(ColourMath.hsv(ColourMath.fromHex("#ff4f64")).hue).toBeCloseTo(
      352.8,
      1,
    );
    expect(ColourMath.hueDistance(352, 10)).toBe(18);
  });

  it("measures contrast the WCAG way", () => {
    expect(ColourMath.contrast([1, 1, 1], [0, 0, 0])).toBeCloseTo(21, 6);
    expect(ColourMath.contrast([0, 0, 0], [0, 0, 0])).toBe(1);
  });

  it("follows the ACES curve: black stays black, a mid grey shifts, bright light clips", () => {
    expect(ColourMath.aces([0, 0, 0], 1)[0]).toBeLessThan(0.001);
    const grey = ColourMath.aces([0.18, 0.18, 0.18], 1)[1];
    expect(grey).toBeGreaterThan(0.1);
    expect(grey).toBeLessThan(0.35);
    expect(ColourMath.aces([50, 50, 50], 1)).toEqual([1, 1, 1]);
  });
});
