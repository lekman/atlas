import { describe, expect, it } from "bun:test";

import { SurfaceGlslWaters } from "./surface-glsl-waters";

const SOURCE = SurfaceGlslWaters.SOURCE;

describe("SurfaceGlslWaters", () => {
  it("reads the ice, the sea and the giant at the painter's scales and thresholds", () => {
    for (const part of [
      "d * 5.0 + vec3(2.0, 0.0, 0.0)",
      "plStep(0.012, abs(k - 0.5))",
      "plField(d * 3.0,",
      "plField(d * 2.0,",
      "plStep(0.66, n)",
      "d.y * 6.5",
      "sin(band * 2.3)",
      "d.y * 9.0",
    ])
      expect(SOURCE).toContain(part);
  });

  it("gives none of the three town lights", () => {
    expect(SOURCE).not.toContain("plTown");
  });

  it("picks one design for each program, in the ramp table's order", () => {
    const order = [
      "plDesert",
      "plDust",
      "plJungle",
      "plSettled",
      "plIce",
      "plOcean",
      "plGas",
    ];
    const picked = [...SOURCE.matchAll(/return (pl[A-Z][a-z]+)\(d\);/g)].map(
      (m) => m[1],
    );
    expect(picked).toEqual(order);
    expect(SOURCE).toContain("#if PL_DESIGN == 0");
  });
});
