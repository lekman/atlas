// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Seeded } from "../random";
import { ColourMath } from "./colour-math";
import { Magnitudes } from "./magnitudes";
import { SkyFrames } from "./sky-frame";
import { StarCatalogue } from "./star-catalogue";

const frame = SkyFrames.make(new Seeded(1));
const stars = StarCatalogue.build(6000, frame, new Seeded(2));
const direction = (i: number) =>
  [0, 1, 2].map((k) => stars.positions[i * 3 + k]!) as never as [
    number,
    number,
    number,
  ];
const luma = (i: number) =>
  ColourMath.luminance(
    [0, 1, 2].map((k) => stars.colours[i * 3 + k]!) as never,
  );

describe("StarCatalogue", () => {
  it("puts every star on the unit sphere", () => {
    for (let i = 0; i < 6000; i++)
      expect(Math.hypot(...direction(i))).toBeCloseTo(1, 5);
  });

  it("crowds the galactic band: far more stars near its plane than an even spread would put there", () => {
    let near = 0;
    for (let i = 0; i < 6000; i++)
      if (Math.abs(SkyFrames.dot(direction(i), frame.galactic.normal)) < 0.15)
        near++;
    // An even spread puts 15% of stars within 0.15 of the plane.
    expect(near / 6000).toBeGreaterThan(0.5);
  });

  it("puts the bright few first, and keeps the rest under the bloom threshold", () => {
    for (let i = 0; i < 6000; i++)
      if (i < Magnitudes.BRIGHT) expect(luma(i)).toBeGreaterThan(0.62);
      else expect(luma(i)).toBeLessThan(0.62);
  });

  it("is the same catalogue for the same seed, so screenshots are stable", () => {
    const again = StarCatalogue.build(6000, frame, new Seeded(2));
    expect(again.positions).toEqual(stars.positions);
    expect(again.colours).toEqual(stars.colours);
  });
});
