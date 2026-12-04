import { describe, expect, it } from "bun:test";

import { Seeded } from "../random";
import { SkyFrames } from "./sky-frame";

describe("SkyFrames", () => {
  it("is the same sky for the same seed", () => {
    expect(SkyFrames.make(new Seeded(7))).toEqual(
      SkyFrames.make(new Seeded(7)),
    );
  });

  it("builds a galactic frame of three directions at right angles", () => {
    const { x, normal, z } = SkyFrames.make(new Seeded(7)).galactic;
    for (const d of [x, normal, z]) expect(Math.hypot(...d)).toBeCloseTo(1, 9);
    expect(SkyFrames.dot(x, normal)).toBeCloseTo(0, 9);
    expect(SkyFrames.dot(x, z)).toBeCloseTo(0, 9);
    expect(SkyFrames.dot(normal, z)).toBeCloseTo(0, 9);
  });

  it("tilts the gas disc 13 to 19 degrees out of the map's plane, with the warm side across it", () => {
    for (const seed of [1, 2, 3, 42]) {
      const { up, warm } = SkyFrames.make(new Seeded(seed));
      const tilt = (Math.acos(up[1]) * 180) / Math.PI;
      expect(tilt).toBeGreaterThan(13);
      expect(tilt).toBeLessThan(19);
      expect(SkyFrames.dot(up, warm)).toBeCloseTo(0, 9);
      expect(Math.hypot(...warm)).toBeCloseTo(1, 9);
    }
  });

  it("keeps the two emission cores apart", () => {
    const [a, b] = SkyFrames.make(new Seeded(42)).cores;
    expect(SkyFrames.dot(a, b)).toBeLessThan(0.4);
  });
});
