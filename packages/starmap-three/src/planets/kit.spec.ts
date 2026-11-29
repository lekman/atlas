import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";

import { SurfaceKit } from "./kit";
import { Noise } from "./noise";

describe("SurfaceKit", () => {
  it("caps the poles and leaves the equator", () => {
    const { caps } = SurfaceKit.of(PLANET_COLOURS.surface);
    const N = Noise.field(1);
    expect(caps(N, [0, 1, 0], [1, 2, 3], 0.88)).toEqual(
      Noise.rgb(PLANET_COLOURS.surface.cap),
    );
    expect(caps(N, [1, 0, 0], [1, 2, 3], 0.88)).toEqual([1, 2, 3]);
  });
});
