// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Seeded } from "../random";
import { Magnitudes } from "./magnitudes";

const field = (count: number) => {
  const random = new Seeded(5);
  return Array.from({ length: count }, () => Magnitudes.light(random, false));
};

describe("Magnitudes", () => {
  it("makes most stars faint and few bright", () => {
    const gains = field(10_000)
      .map((s) => s.gain)
      .sort((a, b) => a - b);
    const median = gains[5000]!;
    const top = gains[9900]!;
    expect(median).toBeLessThan(0.12);
    expect(top).toBeGreaterThan(median * 3);
  });

  it("keeps every ordinary star under the bloom threshold", () => {
    for (const star of field(10_000))
      expect(star.gain).toBeLessThan(Magnitudes.BLOOM);
  });

  it("lets the bright few cross the threshold, drawn larger", () => {
    const random = new Seeded(9);
    for (let i = 0; i < Magnitudes.BRIGHT; i++) {
      const star = Magnitudes.light(random, true);
      expect(star.gain).toBeGreaterThan(Magnitudes.BLOOM);
      expect(star.size).toBeGreaterThan(2.8);
    }
  });

  it("makes brighter stars hotter on average", () => {
    const stars = field(10_000);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const faint = stars.filter((s) => s.gain < 0.1).map((s) => s.temperature);
    const bright = stars.filter((s) => s.gain > 0.3).map((s) => s.temperature);
    expect(mean(bright)).toBeGreaterThan(mean(faint));
  });
});
