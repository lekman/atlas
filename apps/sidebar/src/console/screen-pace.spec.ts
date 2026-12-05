import { describe, expect, it } from "bun:test";

import { ScreenPace } from "./screen-pace";

describe("ScreenPace", () => {
  it("reads every 1.5 seconds while lively, and doubles the wait after each failure up to 30", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map((n) => ScreenPace.delay(n))).toEqual([
      1500, 3000, 6000, 12000, 24000, 30000, 30000,
    ]);
  });

  it("reads every 5 seconds once quiet, backing off from there", () => {
    expect([0, 1, 2, 3].map((n) => ScreenPace.delay(n, false))).toEqual([
      5000, 10000, 20000, 30000,
    ]);
  });
});
