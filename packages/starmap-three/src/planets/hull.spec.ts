// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";

import { HullPainter } from "./hull";

describe("HullPainter", () => {
  it("paints plated metal with lit ports, the same for a seed", () => {
    const hull = HullPainter.paint(5, PLANET_COLOURS);
    expect(hull.light!.some((v, k) => k % 4 !== 3 && v > 0)).toBe(true);
    expect(hull.colour).toEqual(HullPainter.paint(5, PLANET_COLOURS).colour);
  });
});
