// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { PLANET_ORBITS, STAR_RADIUS, STARS } from "@atlas/starmap";
import {
  Mesh,
  PointLight,
  type ShaderMaterial,
  type SphereGeometry,
  Sprite,
} from "three";

import { GLOW, Stars } from "./stars";

const system = {
  id: "s",
  name: "S",
  position: [10, 0, 5] as const,
  company: false,
  star: 0,
};

describe("Stars", () => {
  it("builds a churning surface, two glows and a light, at the system's place", () => {
    const star = Stars.build(system, STARS[0]!, STAR_RADIUS, 32);
    expect(star.group.position.toArray()).toEqual([10, 0, 5]);
    expect(
      star.group.children.filter((c) => c instanceof PointLight),
    ).toHaveLength(1);
    const surface = star.group.children.find((c) => c instanceof Mesh) as Mesh;
    star.churn(10);
    expect(
      (surface.material as ShaderMaterial).uniforms.uTime!.value,
    ).toBeCloseTo(3, 6);
  });

  it("draws the star at STAR_RADIUS, its near glow short of the nearest orbit", () => {
    const star = Stars.build(system, STARS[0]!, STAR_RADIUS, 32);
    const surface = star.group.children.find((c) => c instanceof Mesh) as Mesh;
    expect((surface.geometry as SphereGeometry).parameters.radius).toBe(
      STAR_RADIUS,
    );
    const glows = star.group.children
      .filter((c) => c instanceof Sprite)
      .map((c) => c.scale.x);
    expect(glows).toEqual([STAR_RADIUS * GLOW.near, STAR_RADIUS * GLOW.haze]);
    expect(glows[0]! / 2).toBeLessThan(PLANET_ORBITS[0]);
  });
});
