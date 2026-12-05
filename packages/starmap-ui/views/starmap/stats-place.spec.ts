import { describe, expect, it } from "bun:test";

import { StatsPlace } from "./stats-place";

describe("StatsPlace", () => {
  it("sits at the top on a map wide enough for the cards between the corners' pills", () => {
    expect(StatsPlace.spot({ width: 1280, height: 800 })).toEqual({
      top: 12,
      maxHeight: 776,
    });
    expect(StatsPlace.spot({ width: 608, height: 600 }).top).toBe(12);
  });

  it("starts below the row of pills on a narrow map", () => {
    expect(StatsPlace.spot({ width: 390, height: 700 })).toEqual({
      top: 52,
      maxHeight: 636,
    });
    expect(StatsPlace.spot({ width: 607, height: 600 }).top).toBe(52);
  });

  it("takes nothing from the panels, so opening one cannot move the cards", () => {
    expect(StatsPlace.spot.length).toBe(1);
  });

  it("keeps the height to the space below the spot, and never below zero", () => {
    expect(StatsPlace.spot({ width: 1000, height: 300 }).maxHeight).toBe(276);
    expect(StatsPlace.spot({ width: 390, height: 40 }).maxHeight).toBe(0);
  });
});
