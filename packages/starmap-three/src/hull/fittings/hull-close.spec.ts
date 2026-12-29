import { describe, expect, it } from "bun:test";

import { HULL_LEVELS } from "../hull-detail";
import { CLOSE, HullClose } from "./hull-close";

describe("HullClose", () => {
  it("keeps the fittings hidden until a hull is well inside the closest level", () => {
    expect(CLOSE.from).toBeGreaterThan(HULL_LEVELS[0].from);
    expect(HullClose.grow(12)).toBe(0);
    expect(HullClose.grow(CLOSE.from)).toBe(0);
    expect(HullClose.grow(Number.NaN)).toBe(0);
  });

  it("raises them evenly with the hull's length on screen, with no jump, then holds", () => {
    expect(HullClose.grow(CLOSE.from + 1)).toBeLessThan(0.01);
    expect(HullClose.grow((CLOSE.from + CLOSE.full) / 2)).toBeCloseTo(0.5, 12);
    expect(HullClose.grow(CLOSE.full)).toBe(1);
    expect(HullClose.grow(5000)).toBe(1);
    expect(HullClose.grow(Number.POSITIVE_INFINITY)).toBe(1);
  });
});
