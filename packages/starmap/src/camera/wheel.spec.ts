import { describe, expect, it } from "bun:test";

import { WHEEL } from "./types";
import { WheelZoom } from "./wheel";

const turn = (deltaY: number, deltaMode = 0, ctrlKey = false) => ({
  deltaY,
  deltaMode,
  ctrlKey,
});

describe("WheelZoom", () => {
  it("comes nearer when the wheel scrolls up, and goes farther when it scrolls down", () => {
    expect(WheelZoom.factor(turn(-100))).toBeCloseTo(Math.exp(-0.2), 9);
    expect(WheelZoom.factor(turn(100))).toBeCloseTo(Math.exp(0.2), 9);
  });

  it("asks nothing of a sideways scroll", () => {
    expect(WheelZoom.factor(turn(0))).toBe(1);
  });

  it("counts lines and pages as pixels", () => {
    expect(WheelZoom.factor(turn(3, 1))).toBeCloseTo(
      WheelZoom.factor(turn(3 * WHEEL.line)),
      9,
    );
    expect(WheelZoom.factor(turn(0.1, 2))).toBeCloseTo(
      WheelZoom.factor(turn(0.1 * WHEEL.page)),
      9,
    );
  });

  it("reads a trackpad pinch, which holds Control, faster than a scroll", () => {
    expect(WheelZoom.factor(turn(-10, 0, true))).toBeCloseTo(
      Math.exp(-10 * WHEEL.pinch),
      9,
    );
    expect(WheelZoom.factor(turn(-10, 0, true))).toBeLessThan(
      WheelZoom.factor(turn(-10)),
    );
  });

  it("holds one fast turn to its limit", () => {
    expect(WheelZoom.factor(turn(-10_000))).toBeCloseTo(
      Math.exp(-WHEEL.most),
      9,
    );
    expect(WheelZoom.factor(turn(10_000))).toBeCloseTo(Math.exp(WHEEL.most), 9);
  });
});
