// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { HULL_LEVELS, HullDetail } from "./hull-detail";

describe("HullDetail", () => {
  it("draws every part up close, the larger parts further out, and the outline when small", () => {
    expect(HullDetail.level(400)).toBe(0);
    expect(HullDetail.level(100)).toBe(1);
    expect(HullDetail.level(12)).toBe(2);
  });

  it("keeps a hull at its level until it passes the threshold by a margin, so it does not flicker", () => {
    expect(HullDetail.level(150, 0)).toBe(0);
    expect(HullDetail.level(130, 0)).toBe(1);
    expect(HullDetail.level(170, 1)).toBe(1);
    expect(HullDetail.level(190, 1)).toBe(0);
    expect(HullDetail.level(45, 1)).toBe(1);
    expect(HullDetail.level(30, 1)).toBe(2);
  });

  it("holds each threshold's margin when a hull jumps across two levels at once", () => {
    expect(HullDetail.level(400, 2)).toBe(0);
    expect(HullDetail.level(170, 2)).toBe(1);
    expect(HullDetail.level(50, 2)).toBe(2);
    expect(HullDetail.level(10, 0)).toBe(2);
    expect(HullDetail.level(45, 0)).toBe(1);
    expect(HullDetail.level(140, 0)).toBe(0);
  });

  it("measures a hull's length on screen from its distance and the camera", () => {
    const half = Math.tan((50 * Math.PI) / 360);
    expect(HullDetail.pixels(2 * half * 10, 10, 50, 900)).toBeCloseTo(900, 6);
    expect(HullDetail.pixels(1, 20, 50, 900)).toBeCloseTo(
      HullDetail.pixels(1, 10, 50, 900) / 2,
      6,
    );
  });

  it("keeps fewer parts and fewer sides at each coarser level", () => {
    for (let i = 1; i < HULL_LEVELS.length; i++) {
      expect(HULL_LEVELS[i]!.drop).toBeGreaterThan(HULL_LEVELS[i - 1]!.drop);
      expect(HULL_LEVELS[i]!.sides).toBeLessThan(HULL_LEVELS[i - 1]!.sides);
      expect(HULL_LEVELS[i]!.from).toBeLessThan(HULL_LEVELS[i - 1]!.from);
    }
  });
});
