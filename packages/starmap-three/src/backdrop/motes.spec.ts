// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { Motes } from "./motes";

describe("Motes", () => {
  it("keeps every mote in the unit cube the shader wraps, in three depths", () => {
    const motes = new Motes(500);
    const position = motes.points.geometry.getAttribute("position");
    for (let i = 0; i < position.count * 3; i++) {
      const v = position.array[i]!;
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    const depths = new Set(motes.points.geometry.getAttribute("aScale").array);
    expect(depths.size).toBe(3);
  });

  it("hides under reduced motion and when the tier draws none", () => {
    const motes = new Motes(500);
    motes.setCount(400);
    motes.update(200, false);
    expect(motes.points.visible).toBe(true);
    expect(motes.points.material.uniforms.uHalfHeight!.value).toBe(200);
    motes.update(200, true);
    expect(motes.points.visible).toBe(false);
    motes.setCount(0);
    motes.update(200, false);
    expect(motes.points.visible).toBe(false);
  });
});
