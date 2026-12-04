import { describe, expect, it } from "bun:test";

import { RepeatWrapping } from "three";

import { HullTextures } from "./hull-textures";

describe("HullTextures", () => {
  it("bakes one shared, tiling set, quickly enough to do at load", () => {
    const start = performance.now();
    const set = HullTextures.get();
    const took = performance.now() - start;
    expect(HullTextures.get()).toBe(set);
    for (const map of [
      set.detail,
      set.normal,
      set.surface,
      set.macro,
      set.macroNormal,
    ]) {
      expect(map.wrapS).toBe(RepeatWrapping);
      expect(map.userData.shared).toBe(true);
    }
    expect(set.detail.image.width).toBe(256);
    expect(set.macro.image.width).toBe(128);
    expect(set.macroTile / set.tile).toBe(8);
    expect(took).toBeLessThan(1000);
  });
});
