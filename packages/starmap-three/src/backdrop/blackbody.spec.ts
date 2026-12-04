import { describe, expect, it } from "bun:test";

import { Blackbody } from "./blackbody";
import { ColourMath } from "./colour-math";

describe("Blackbody", () => {
  it("runs from red at the cool end to blue-white at the hot end", () => {
    const [r0, , b0] = Blackbody.curve(0);
    const [r1, , b1] = Blackbody.curve(1);
    expect(r0).toBeGreaterThan(b0);
    expect(b1).toBeGreaterThanOrEqual(r1 - 0.25);
  });

  it("keeps every star's luminance at 1, so temperature moves only the hue", () => {
    for (const t of [0, 0.2, 0.5, 0.8, 1])
      expect(ColourMath.luminance(Blackbody.star(t))).toBeCloseTo(1, 6);
  });

  it("softens the coolest star toward white, so it is a warm point and not a saturated amber", () => {
    const cool = ColourMath.hsv(Blackbody.star(0).map((c) => c * 0.2) as never);
    expect(cool.saturation).toBeLessThan(0.6);
  });
});
