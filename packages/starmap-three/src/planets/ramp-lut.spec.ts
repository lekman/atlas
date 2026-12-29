import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";

import { Noise } from "./noise";
import { RampLut } from "./ramp-lut";

describe("RampLut", () => {
  it("gives each sphere design its own row", () => {
    const designs = [
      "desert",
      "dust",
      "jungle",
      "settled",
      "ice",
      "ocean",
      "gas-giant",
    ] as const;
    expect(designs.map((design) => RampLut.row(design))).toEqual([
      0, 1, 2, 3, 4, 5, 6,
    ]);
  });

  it("holds each ramp as the painter reads it, texel for texel", () => {
    const pixels = RampLut.pixels(PLANET_COLOURS.ramps);
    expect(pixels).toHaveLength(256 * 8 * 4);
    for (const [row, ramp] of [
      [3, PLANET_COLOURS.ramps.settled],
      [5, PLANET_COLOURS.ramps.isle],
      [6, PLANET_COLOURS.ramps.gas],
    ] as const)
      for (const column of [0, 77, 128, 200, 255]) {
        const at = (row * 256 + column) * 4;
        const [r, g, b] = Noise.ramp(ramp, (column + 0.5) / 256);
        expect([...pixels.subarray(at, at + 4)]).toEqual([
          Math.floor(r),
          Math.floor(g),
          Math.floor(b),
          255,
        ]);
      }
  });

  it("makes one table for a set of colours, shared by every planet and kept when one is freed", () => {
    const texture = RampLut.texture(PLANET_COLOURS);
    expect(RampLut.texture(PLANET_COLOURS)).toBe(texture);
    expect(texture.userData.shared).toBe(true);
    expect([texture.image.width, texture.image.height]).toEqual([256, 8]);
    expect(RampLut.texture({ ...PLANET_COLOURS })).not.toBe(texture);
  });
});
