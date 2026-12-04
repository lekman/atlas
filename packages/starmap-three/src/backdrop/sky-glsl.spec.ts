import { describe, expect, it } from "bun:test";

import { SkyGlsl } from "./sky-glsl";

const uniforms = (source: string) =>
  [...source.matchAll(/uniform \w+ (\w+);/g)].map((m) => m[1]);

describe("SkyGlsl", () => {
  it("reads the view direction from the vertex position, so the sky sits on the camera", () => {
    expect(SkyGlsl.VERTEX).toContain("vDir = world.xyz - cameraPosition");
  });

  it("samples the baked cube and shapes the light under a ceiling", () => {
    expect(uniforms(SkyGlsl.FRAGMENT)).toEqual([
      "uSky",
      "uSeed",
      "uDetail",
      "uFilament",
      "uTone",
      "uSaturation",
    ]);
    expect(SkyGlsl.FRAGMENT).toContain("min(shaped, uTone.w)");
  });
});
