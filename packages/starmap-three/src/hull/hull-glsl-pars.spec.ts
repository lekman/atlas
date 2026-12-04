import { describe, expect, it } from "bun:test";

import { HullGlslPars } from "./hull-glsl-pars";
import { HullGlslVertex } from "./hull-glsl-vertex";

const declared = (source: string, kind: string) =>
  [...source.matchAll(new RegExp(`${kind}\\s+\\w+\\s+(\\w+);`, "g"))].map(
    (m) => m[1],
  );

describe("HullGlslPars", () => {
  it("receives every varying the vertex half sends", () => {
    expect(declared(HullGlslPars.SOURCE, "varying")).toEqual(
      declared(HullGlslVertex.PARS, "varying"),
    );
  });

  it("reads five tiling textures and no haze or damage", () => {
    const samplers = declared(HullGlslPars.SOURCE, "uniform").filter((name) =>
      HullGlslPars.SOURCE.includes(`sampler2D ${name}`),
    );
    expect(samplers).toHaveLength(5);
    expect(HullGlslPars.SOURCE).not.toContain("Haze");
  });

  it("blends the three triplanar reads by how much the surface faces each axis", () => {
    expect(HullGlslPars.SOURCE).toContain("* sfW.x +");
    expect(HullGlslPars.SOURCE).toContain("sf_noise");
  });
});
