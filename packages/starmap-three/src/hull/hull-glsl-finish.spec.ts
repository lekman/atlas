import { describe, expect, it } from "bun:test";

import { HullGlslFinish } from "./hull-glsl-finish";

describe("HullGlslFinish", () => {
  it("paints the band in the ship's colour, placed by hull radii toward the nose", () => {
    expect(HullGlslFinish.SOURCE).toContain("p.z / max(vSfShip.y, 1.0)");
    expect(HullGlslFinish.SOURCE).toContain("vSfBand.rgb * uSfBandLit");
    expect(HullGlslFinish.SOURCE).toContain(
      "vSfBand.rgb * (sfPaint * uSfBand.w)",
    );
  });

  it("lights windows and drives in neutral uniforms, never a hue of their own", () => {
    expect(HullGlslFinish.SOURCE).toContain("uSfWindow * (");
    expect(HullGlslFinish.SOURCE).toContain("uSfDrive * drive");
    expect(HullGlslFinish.SOURCE).not.toMatch(
      /vec3\(\s*1\.0\s*,\s*0\.[0-9]+\s*,/,
    );
  });

  it("does not flicker, since motion comes only from events", () => {
    expect(HullGlslFinish.SOURCE).not.toContain("uTime");
    expect(HullGlslFinish.SOURCE).not.toContain("sin(");
  });
});
