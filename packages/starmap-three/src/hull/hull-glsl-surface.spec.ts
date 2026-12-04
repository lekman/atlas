import { describe, expect, it } from "bun:test";

import { HullGlslSurface } from "./hull-glsl-surface";

describe("HullGlslSurface", () => {
  it("reads the plating in the hull's own metres, with tiles that grow slower than the hull", () => {
    expect(HullGlslSurface.SOURCE).toContain("vec3  p    = vSfLocal");
    expect(HullGlslSurface.SOURCE).toContain(
      "pow(max(vSfShip.y, 1.0) / 40.0, 0.55)",
    );
  });

  it("fades the finer tiers as a pixel grows past them, and never the armour blocks", () => {
    expect(HullGlslSurface.SOURCE).toContain("sfFine   = 1.0 - smoothstep(");
    expect(HullGlslSurface.SOURCE).toContain("sfCoarse = 1.0 - smoothstep(");
    expect(HullGlslSurface.SOURCE).not.toContain("sfMacroFade");
  });

  it("lifts edges found from the turning normal and the baked lip", () => {
    expect(HullGlslSurface.SOURCE).toContain("length(fwidth(n))");
    expect(HullGlslSurface.SOURCE).toContain("base *= 1.0 + sfEdge * 0.35");
  });
});
