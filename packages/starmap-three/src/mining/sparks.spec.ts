import { describe, expect, it } from "bun:test";

import { Sparks } from "./sparks";

describe("Sparks", () => {
  it("gives every mote a seed of its own, the same on every load", () => {
    const seeds = Sparks.make().geometry.getAttribute("aSeed");
    expect(seeds.count).toBeGreaterThan(20);
    expect(new Set(seeds.array).size).toBeGreaterThan(seeds.count * 3);
    expect(Sparks.make().geometry.getAttribute("aSeed").array).toEqual(
      seeds.array,
    );
  });

  it("is never left out of view, since its shader places it", () => {
    expect(Sparks.make().frustumCulled).toBe(false);
  });
});
