import { describe, expect, it } from "bun:test";

import { Hues } from "./hues";

describe("Hues", () => {
  it("reads hue, saturation and value", () => {
    expect(Hues.hsv(0xff0000)).toEqual({ hue: 0, saturation: 1, value: 1 });
    expect(Hues.hsv(0x808080).saturation).toBe(0);
  });

  it("finds each status family, and lets muted, dark and distant colours be", () => {
    expect(Hues.statusLike(0x5dffa0)).toBe("running");
    expect(Hues.statusLike(0x59c8ff)).toBe("watching");
    expect(Hues.statusLike(0xffb340)).toBe("waiting");
    expect(Hues.statusLike(0xff4f64)).toBe("blocked");
    expect(Hues.statusLike(0xcfa978)).toBeNull();
    expect(Hues.statusLike(0x176385)).toBeNull();
    expect(Hues.statusLike(0xb48cff)).toBeNull();
  });
});
