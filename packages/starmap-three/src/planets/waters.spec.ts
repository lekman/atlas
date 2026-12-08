import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";

import { Noise } from "./noise";
import { Waters } from "./waters";

describe("Waters", () => {
  it("paints the ice, sea and gas worlds without night lights", () => {
    const N = Noise.field(2);
    for (const paint of Object.values(Waters.of(PLANET_COLOURS)))
      expect(paint(N, 0.3, 0.4, 0.5).e ?? 0).toBe(0);
  });
});
