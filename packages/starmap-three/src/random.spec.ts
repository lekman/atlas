import { describe, expect, it } from "bun:test";

import { Seeded } from "./random";

describe("Seeded", () => {
  it("repeats for a seed and stays in range", () => {
    const a = new Seeded(7);
    const b = new Seeded(7);
    for (let i = 0; i < 100; i++) {
      const x = a.between(2, 5);
      expect(x).toBe(b.between(2, 5));
      expect(x).toBeGreaterThanOrEqual(2);
      expect(x).toBeLessThan(5);
    }
  });

  it("spreads gauss around 0 with a standard deviation near 1", () => {
    const random = new Seeded(11);
    const draws = Array.from({ length: 4000 }, () => random.gauss());
    const mean = draws.reduce((a, b) => a + b, 0) / draws.length;
    const spread = Math.sqrt(
      draws.reduce((a, b) => a + (b - mean) ** 2, 0) / draws.length,
    );
    expect(Math.abs(mean)).toBeLessThan(0.05);
    expect(spread).toBeCloseTo(1, 1);
  });

  it("gives directions of length 1", () => {
    const random = new Seeded(3);
    for (let i = 0; i < 50; i++)
      expect(Math.hypot(...random.direction())).toBeCloseTo(1, 9);
  });

  it("hashes text to the same whole-number seed every time, and different text to another", () => {
    expect(Seeded.hash("release")).toBe(Seeded.hash("release"));
    expect(Seeded.hash("release")).not.toBe(Seeded.hash("schema"));
    expect(Number.isInteger(Seeded.hash(""))).toBe(true);
  });
});
