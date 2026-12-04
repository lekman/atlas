import { describe, expect, it } from "bun:test";

import { Blend } from "./blend";

describe("Blend", () => {
  it("takes 3 seconds plus one for every 420 units, at most 8", () => {
    expect(Blend.duration(0)).toBe(3);
    expect(Blend.duration(840)).toBe(5);
    expect(Blend.duration(10_000)).toBe(8);
  });

  it("eases in and out", () => {
    expect(Blend.ease(0, 4)).toBe(0);
    expect(Blend.ease(2, 4)).toBe(0.5);
    expect(Blend.ease(4, 4)).toBe(1);
    expect(Blend.ease(0.4, 4)).toBeLessThan(0.1);
  });
});
