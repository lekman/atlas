import { describe, expect, it } from "bun:test";

import { STARS } from "@atlas/starmap";
import { Mesh, PointLight, type ShaderMaterial } from "three";

import { Stars } from "./stars";

const system = {
  id: "s",
  name: "S",
  position: [10, 0, 5] as const,
  company: false,
  star: 0,
};

describe("Stars", () => {
  it("builds a churning surface, two glows and a light, at the system's place", () => {
    const star = Stars.build(system, STARS[0]!, 32);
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
});
