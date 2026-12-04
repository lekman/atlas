import { describe, expect, it } from "bun:test";

import { ColourMath } from "../backdrop/colour-math";
import { Magnitudes } from "../backdrop/magnitudes";
import { BAND, BandColour } from "./band-colour";

/** The status colours the Star Map stories use. */
const STATUS = ["#ffb340", "#5dffa0", "#59c8ff", "#ff4f64"] as const;

/** From deep shadow to a sunlit face, as light on a white surface. */
const LIGHT = [0, 0.1, 0.3, 0.6, 1, 1.5, 2.5] as const;

describe("BandColour", () => {
  it("holds every status hue within 5° of itself from shadow to sun, for a fully painted band under white light", () => {
    for (const css of STATUS) {
      const own = ColourMath.hsv(ColourMath.fromHex(css)).hue;
      for (const light of LIGHT)
        expect(
          ColourMath.hueDistance(BandColour.hue(css, light), own),
        ).toBeLessThan(5);
    }
  });

  it("keeps needs-you amber away from orange and from the red of blocked", () => {
    for (const light of LIGHT) {
      const hue = BandColour.hue("#ffb340", light);
      expect(hue).toBeGreaterThan(33);
      expect(hue).toBeLessThan(42);
    }
  });

  it("stays under the bloom threshold in full sun, so the ring and beacon keep the glow", () => {
    for (const css of STATUS)
      expect(ColourMath.luminance(BandColour.radiance(css, 2.5))).toBeLessThan(
        Magnitudes.BLOOM,
      );
  });

  it("sits between the hull's middle and its nose", () => {
    expect(BAND.start).toBeGreaterThanOrEqual(0);
    expect(BAND.end).toBeLessThan(0.5);
    expect(BAND.glow).toBeGreaterThan(BAND.lit);
  });
});
