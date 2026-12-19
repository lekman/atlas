// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";
import { RepeatWrapping, type SphereGeometry } from "three";

import { Painter } from "./painter";
import { Textures } from "./textures";

describe("Textures", () => {
  it("lights a surface only where it has night lights", () => {
    expect(
      Textures.surface(Painter.sphere("settled", 3, 128, PLANET_COLOURS), {
        roughness: 0.9,
      }).emissiveMap,
    ).not.toBeNull();
    expect(
      Textures.surface(Painter.sphere("ice", 3, 32, PLANET_COLOURS), {
        roughness: 0.5,
      }).emissiveMap,
    ).toBeNull();
  });

  it("repeats a hull, and sizes glows and air", () => {
    expect(Textures.hull(1, 14, 1, PLANET_COLOURS).map!.wrapS).toBe(
      RepeatWrapping,
    );
    expect(Textures.glow(0xffffff, 30, 0.5).scale.x).toBe(30);
    expect(
      (Textures.atmosphere(10, 0xffffff).geometry as SphereGeometry).parameters
        .radius,
    ).toBe(10);
  });
});
