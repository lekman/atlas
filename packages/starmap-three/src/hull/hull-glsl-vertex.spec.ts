import { describe, expect, it } from "bun:test";

import { HullGlslVertex } from "./hull-glsl-vertex";

const declared = (source: string, kind: string) =>
  [...source.matchAll(new RegExp(`${kind}\\s+\\w+\\s+(\\w+);`, "g"))].map(
    (m) => m[1],
  );

describe("HullGlslVertex", () => {
  it("reads the band, seed and hull radius per ship, and the mask and cavity light per vertex", () => {
    expect(declared(HullGlslVertex.PARS, "attribute")).toEqual([
      "aBand",
      "aSeed",
      "aHullR",
      "aMask",
      "aAO",
    ]);
  });

  it("hands the fragment half the hull's own position and axes, with the instance's scale taken out", () => {
    expect(HullGlslVertex.LOCAL).toContain("vSfLocal = transformed");
    expect(HullGlslVertex.BASIS).toContain("normalize(sfIm[0])");
    expect(HullGlslVertex.NORMAL).toContain("vSfNormalL = objectNormal");
  });
});
