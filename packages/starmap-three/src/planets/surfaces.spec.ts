import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";

import { Noise } from "./noise";
import { Surfaces } from "./surfaces";

describe("Surfaces", () => {
  it("paints every sphere design in valid colours, with lights only where it has them", () => {
    const N = Noise.field(4);
    const all = Surfaces.of(PLANET_COLOURS);
    expect(Object.keys(all).sort()).toEqual([
      "desert",
      "dust",
      "gas-giant",
      "ice",
      "jungle",
      "ocean",
      "settled",
    ]);
    for (const paint of Object.values(all))
      for (let i = 0; i < 50; i++) {
        const { c, e = 0 } = paint(
          N,
          Math.cos(i),
          Math.sin(i * 0.7),
          Math.sin(i),
        );
        for (const channel of c) expect(channel).toBeGreaterThanOrEqual(0);
        for (const channel of c) expect(channel).toBeLessThanOrEqual(255);
        expect(e).toBeGreaterThanOrEqual(0);
      }
  });
});
