import { describe, expect, it } from "bun:test";
import { LinearFilter } from "three";

import { GlowTexture } from "./glow";

describe("GlowTexture", () => {
  it("falls from full at the centre to clear at the edge, through the sketch's stops", () => {
    expect(GlowTexture.alpha(0)).toBe(1);
    expect(GlowTexture.alpha(0.22)).toBeCloseTo(0.55, 6);
    expect(GlowTexture.alpha(0.55)).toBeCloseTo(0.12, 6);
    expect(GlowTexture.alpha(1)).toBe(0);
    for (let d = 0.01; d < 1; d += 0.01)
      expect(GlowTexture.alpha(d)).toBeLessThanOrEqual(
        GlowTexture.alpha(d - 0.01),
      );
  });

  it("is smoothly filtered, with mipmaps, and shared", () => {
    const { texture } = GlowTexture;
    expect(texture.magFilter).toBe(LinearFilter);
    expect(texture.generateMipmaps).toBe(true);
    expect(texture.userData.shared).toBe(true);
  });
});
