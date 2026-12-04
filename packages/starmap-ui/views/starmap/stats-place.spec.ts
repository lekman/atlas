import { describe, expect, it } from "bun:test";

import { StatsPlace } from "./stats-place";

const open = { open: true, width: 300, height: 220 };
const pill = { open: false, width: 300, height: 220 };

describe("StatsPlace", () => {
  it("sits at the top between two open panels when the gap fits", () => {
    expect(StatsPlace.spot(1200, open, open)).toEqual({
      top: 12,
      left: 324,
      right: 324,
    });
  });

  it("leaves room for a pill where a panel is collapsed", () => {
    expect(StatsPlace.spot(800, pill, open)).toEqual({
      top: 12,
      left: 152,
      right: 324,
    });
  });

  it("moves below the taller open panel when the gap is too narrow", () => {
    const short = { ...open, height: 120 };
    expect(StatsPlace.spot(640, short, open)).toEqual({
      top: 244,
      left: 12,
      right: 12,
    });
  });

  it("moves below the pills on a narrow map with both panels collapsed", () => {
    expect(StatsPlace.spot(375, pill, pill)).toEqual({
      top: 52,
      left: 12,
      right: 12,
    });
  });
});
