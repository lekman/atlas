import { describe, expect, it } from "bun:test";

import { SurfaceGlslLands } from "./surface-glsl-lands";

const SOURCE = SurfaceGlslLands.SOURCE;

describe("SurfaceGlslLands", () => {
  it("reads each land world's noise at the painter's scale", () => {
    for (const scale of ["d * 2.2", "d * 2.4", "d * 2.6", "d * 2.1"])
      expect(SOURCE).toContain(`plField(${scale},`);
  });

  it("keeps the painter's thresholds: the coasts, the caps, and where towns stand", () => {
    for (const edge of [
      "plStep(0.46, n)",
      "plStep(0.5, n)",
      "plCap(d, 0.9)",
      "plCap(d, 0.88)",
      "plStep(0.62, n)",
      "plStep(0.8, abs(d.y))",
      "plStep(0.6, abs(d.y))",
      "towns, 0.76)",
      "towns, 0.79)",
      "towns, 0.6)",
    ])
      expect(SOURCE).toContain(edge);
  });

  it("gives every world a height from the smoothed field, and lights only to the worlds with towns", () => {
    expect(SOURCE.match(/float h = plRelief;/g)).toHaveLength(4);
    expect(SOURCE).toContain("PlSurface(c, 0.0, mix(0.46, h, land)");
    expect(SOURCE.match(/plTown\(/g)).toHaveLength(3);
  });

  it("hides town lights under cloud and ice", () => {
    expect(SOURCE).toContain("(1.0 - cover * 0.85)");
    expect(SOURCE).toContain("* (1.0 - cap)");
  });
});
