import { describe, expect, it } from "bun:test";

import { ColourMath } from "../backdrop/colour-math";
import { ENGINE_GLOW } from "./engine-glow";

const css = `#${ENGINE_GLOW.toString(16).padStart(6, "0")}`;

describe("ENGINE_GLOW", () => {
  it("has too little colour to read as any status, at every brightness it burns", () => {
    const glow = ColourMath.fromHex(css);
    for (const k of [0.1, 0.3, 0.6, 1, 2, 4]) {
      const shown = ColourMath.hsv(
        ColourMath.aces(glow.map((c) => c * k) as never, 1.05),
      );
      expect(shown.saturation).toBeLessThan(0.06);
    }
  });

  it("is no longer the watching blue the first sketch burned", () => {
    expect(ColourMath.hsv(ColourMath.fromHex(css)).saturation).toBeLessThan(
      ColourMath.hsv(ColourMath.fromHex("#9fd8ff")).saturation / 5,
    );
  });
});
