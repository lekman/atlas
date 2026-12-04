import { describe, expect, it } from "bun:test";

import { SkyBakeGlsl } from "./sky-bake-glsl";

const uniforms = (source: string) =>
  [...source.matchAll(/uniform \w+ (\w+);/g)].map((m) => m[1]);

describe("SkyBakeGlsl", () => {
  it("takes the frame and the palette as uniforms", () => {
    expect(uniforms(SkyBakeGlsl.FRAGMENT)).toEqual([
      "uSeed",
      "uUp",
      "uWarm",
      "uGalaxyNormal",
      "uCoreA",
      "uCoreB",
      "uTeal",
      "uBrown",
      "uIndigo",
    ]);
  });

  it("has no sun disc, flare or distant galaxy, since every star on the map is a client's system", () => {
    expect(SkyBakeGlsl.FRAGMENT).not.toMatch(/uSun|flare|uGalaxyC\b/i);
  });
});
