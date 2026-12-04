import { describe, expect, it } from "bun:test";

import { StatsPlace } from "./stats-place";

const open = { open: true, width: 300, height: 220 };
const pill = { open: false, width: 300, height: 220 };

describe("StatsPlace", () => {
  it("sits at the top between two open panels when the gap fits", () => {
    expect(StatsPlace.spot({ width: 1200, height: 800 }, open, open)).toEqual({
      top: 12,
      left: 324,
      right: 324,
      maxHeight: 776,
    });
  });

  it("leaves room for a pill where a panel is collapsed", () => {
    expect(StatsPlace.spot({ width: 800, height: 600 }, pill, open)).toEqual({
      top: 12,
      left: 152,
      right: 324,
      maxHeight: 576,
    });
  });

  it("moves below the taller open panel when the gap is too narrow", () => {
    const short = { ...open, height: 120 };
    expect(StatsPlace.spot({ width: 640, height: 640 }, short, open)).toEqual({
      top: 244,
      left: 12,
      right: 12,
      maxHeight: 384,
    });
  });

  it("moves below the pills on a narrow map with both panels collapsed", () => {
    expect(StatsPlace.spot({ width: 375, height: 600 }, pill, pill)).toEqual({
      top: 52,
      left: 12,
      right: 12,
      maxHeight: 536,
    });
  });

  it("keeps the height to the space below the spot, and never below zero", () => {
    expect(
      StatsPlace.spot({ width: 640, height: 300 }, open, open).maxHeight,
    ).toBe(44);
    expect(
      StatsPlace.spot({ width: 640, height: 200 }, open, open).maxHeight,
    ).toBe(0);
  });
});
