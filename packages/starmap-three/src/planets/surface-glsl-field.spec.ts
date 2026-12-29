import { describe, expect, it } from "bun:test";

import { SurfaceGlslField } from "./surface-glsl-field";

const SOURCE = SurfaceGlslField.SOURCE;

describe("SurfaceGlslField", () => {
  it("hashes with the painter's own numbers, so a planet keeps its continents", () => {
    for (const constant of [
      "374761393u",
      "668265263u",
      "1440662683u",
      "1274126177u",
      ">> 13u",
      ">> 16u",
      "4294967296.0",
    ])
      expect(SOURCE).toContain(constant);
    expect(SOURCE).toContain("uint(uPlSeed)");
  });

  it("sums the painter's layers as the painter does: half as strong, 2.03 times as fine, 17.1 apart", () => {
    expect(SOURCE).toContain("float(i) * 17.1");
    expect(SOURCE).toContain("amplitude *= 0.5;");
    expect(SOURCE).toContain("frequency *= 2.03;");
    expect(SOURCE).toContain("if (i < octaves) total += amplitude;");
  });

  it("fades a layer finer than a pixel, and keeps the height to layers a few pixels wide", () => {
    expect(SOURCE).toContain("smoothstep(0.30, 0.85, foot * frequency)");
    expect(SOURCE).toContain("smoothstep(0.07, 0.24, foot * frequency)");
    expect(SOURCE).toContain("plRelief = 0.5 + hills / total;");
  });

  it("softens an edge by a pixel, not by a texel", () => {
    expect(SOURCE).toContain("fwidth(x) * 0.75");
  });

  it("uses no word GLSL keeps for itself as a name", () => {
    for (const word of [
      "smooth",
      "flat",
      "sample",
      "filter",
      "input",
      "output",
      "common",
      "partition",
      "active",
    ])
      expect(SOURCE).not.toMatch(
        new RegExp(
          `(float|vec3|vec2|int)\\s+[a-zA-Z, =0-9.]*\\b${word}\\b\\s*(=|,|;)`,
        ),
      );
  });
});
