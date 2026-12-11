import { describe, expect, it } from "bun:test";

import { StarSpread } from "./star-spread";

describe("StarSpread", () => {
  it("finds the middle of the stars and how far they reach", () => {
    expect(
      StarSpread.of([
        [0, 0, 0],
        [10, 0, 0],
        [5, 0, 0],
      ]),
    ).toEqual({ centre: [5, 0, 0], width: 10, reach: 5 });
  });

  it("is nothing at the middle of an empty map", () => {
    expect(StarSpread.of([])).toEqual({
      centre: [0, 0, 0],
      width: 0,
      reach: 0,
    });
  });
});
