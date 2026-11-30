import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";

import { Painter } from "./painter";
import type { SphereDesign } from "./surfaces";

const spheres: SphereDesign[] = [
  "desert",
  "dust",
  "jungle",
  "settled",
  "ice",
  "ocean",
  "gas-giant",
];

describe("Painter", () => {
  it("paints every sphere design the same way for a seed, with full alpha", () => {
    for (const design of spheres) {
      const a = Painter.sphere(design, 11, 32, PLANET_COLOURS);
      expect(a.height).toBe(16);
      expect(a.colour).toEqual(
        Painter.sphere(design, 11, 32, PLANET_COLOURS).colour,
      );
      for (let k = 3; k < a.colour.length; k += 4)
        expect(a.colour[k]).toBe(255);
    }
  });

  it("lights the settled world's coasts and leaves the ice world dark", () => {
    expect(
      Painter.sphere("settled", 3, 128, PLANET_COLOURS).light,
    ).not.toBeNull();
    expect(Painter.sphere("ice", 3, 64, PLANET_COLOURS).light).toBeNull();
  });

  it("paints a habitat strip that wraps", () => {
    expect(Painter.strip(5, PLANET_COLOURS).colour.length).toBe(512 * 64 * 4);
  });

  it("paints a surface once, and hands the same pixels to every later build", () => {
    expect(Painter.sphere("ocean", 99, 64, PLANET_COLOURS)).toBe(
      Painter.sphere("ocean", 99, 64, PLANET_COLOURS),
    );
  });

  it("keeps only the 48 most recently used surfaces", () => {
    const first = Painter.sphere("ice", 1000, 8, PLANET_COLOURS);
    for (let seed = 1001; seed <= 1048; seed++)
      Painter.sphere("ice", seed, 8, PLANET_COLOURS);
    expect(Painter.sphere("ice", 1000, 8, PLANET_COLOURS)).not.toBe(first);
    const recent = Painter.sphere("ice", 1048, 8, PLANET_COLOURS);
    expect(Painter.sphere("ice", 1048, 8, PLANET_COLOURS)).toBe(recent);
  });
});
