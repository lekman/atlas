import { describe, expect, it } from "bun:test";

import { GlslNoise } from "./glsl-noise";

describe("GlslNoise", () => {
  it("defines the hash, noise, fractal and ridged noise the sky shaders call", () => {
    for (const name of [
      "float sf_hash11(",
      "vec3 sf_hash33(",
      "float sf_noise(",
      "float sf_fbm(",
      "float sf_ridge(",
    ])
      expect(GlslNoise.SOURCE).toContain(name);
  });

  it("uses no sine in its hash, which bands far from the origin", () => {
    expect(GlslNoise.SOURCE).not.toContain("sin(");
  });
});
