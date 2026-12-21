import { describe, expect, it } from "bun:test";

import { StatsPlace } from "./stats-place";

const free = { controlsOpen: false, beamsOpen: false };

describe("StatsPlace", () => {
  it("sits on the bottom margin of a wide map, and may reach up to below the top pills", () => {
    expect(StatsPlace.spot({ width: 1280, height: 800 }, free)).toEqual({
      shown: true,
      bottom: 12,
      maxHeight: 800 - 52 - 12,
    });
  });

  it("keeps to the lower half under an open Controls panel", () => {
    const spot = StatsPlace.spot(
      { width: 858, height: 369 },
      { controlsOpen: true, beamsOpen: true },
    );
    expect(spot).toEqual({ shown: true, bottom: 12, maxHeight: 172 });
  });

  it("sits above the row of pills on a narrow map, and gives way to open Beams there", () => {
    expect(StatsPlace.spot({ width: 390, height: 600 }, free)).toEqual({
      shown: true,
      bottom: 52,
      maxHeight: 600 - 52 - 52,
    });
    expect(
      StatsPlace.spot(
        { width: 390, height: 600 },
        { controlsOpen: false, beamsOpen: true },
      ).shown,
    ).toBe(false);
    expect(
      StatsPlace.spot(
        { width: 656, height: 600 },
        { controlsOpen: false, beamsOpen: true },
      ).shown,
    ).toBe(true);
  });

  it("never gives a negative height", () => {
    expect(StatsPlace.spot({ width: 390, height: 40 }, free).maxHeight).toBe(0);
  });

  it("calls a phone's map small, in portrait and in landscape, and a laptop's not", () => {
    expect(StatsPlace.small({ width: 390, height: 600 })).toBe(true);
    expect(StatsPlace.small({ width: 858, height: 369 })).toBe(true);
    expect(StatsPlace.small({ width: 1280, height: 700 })).toBe(false);
  });
});
