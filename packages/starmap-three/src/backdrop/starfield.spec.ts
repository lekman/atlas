// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { SkyFrames } from "./sky-frame";
import { Seeded } from "../random";
import { Starfield } from "./starfield";

describe("Starfield", () => {
  const field = new Starfield(SkyFrames.make(new Seeded(1)), 3000);

  it("puts every star on the unit sphere the rig scales, with a colour and a size", () => {
    const geometry = field.points.geometry;
    const position = geometry.getAttribute("position");
    expect(position.count).toBe(3000);
    expect(geometry.getAttribute("aColour").count).toBe(3000);
    expect(geometry.getAttribute("aSize").count).toBe(3000);
    for (let i = 0; i < position.count; i += 97)
      expect(
        Math.hypot(position.getX(i), position.getY(i), position.getZ(i)),
      ).toBeCloseTo(1, 5);
  });

  it("sizes stars from brightness alone, never from distance", () => {
    expect(field.points.material.vertexShader).not.toContain("mvPosition.z");
    field.setPixelRatio(2);
    expect(field.points.material.uniforms.uPixelRatio!.value).toBe(2);
  });

  it("draws only as many stars as the tier asks for", () => {
    field.setCount(1200);
    expect(field.points.geometry.drawRange.count).toBe(1200);
  });
});
