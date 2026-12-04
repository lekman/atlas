import { describe, expect, it } from "bun:test";

import { WebGLCoordinateSystem } from "three";

import { Seeded } from "../random";
import { ColourMath } from "./colour-math";
import { SkyBake } from "./sky-bake";
import { SkyBakeGlsl } from "./sky-bake-glsl";
import { SkyFrames } from "./sky-frame";

describe("SkyBake", () => {
  const uniforms = SkyBake.uniforms(SkyFrames.make(new Seeded(1)));

  it("hands the bake shader every uniform it declares", () => {
    const declared = [
      ...SkyBakeGlsl.FRAGMENT.matchAll(/uniform \w+ (\w+);/g),
    ].map((m) => m[1]);
    expect(Object.keys(uniforms).sort()).toEqual(declared.sort() as string[]);
  });

  it("hands over the palette's hues at luminance 1, so the shader alone sets the brightness", () => {
    for (const colour of [uniforms.uTeal, uniforms.uBrown, uniforms.uIndigo])
      expect(ColourMath.luminance(colour.value.toArray())).toBeCloseTo(1, 6);
  });

  it("needs a real WebGL renderer, which only a browser has", () => {
    expect(() =>
      SkyBake.run(null as never, 16, SkyFrames.make(new Seeded(1))),
    ).toThrow();
  });

  it("puts the renderer's target back when a face fails to draw", () => {
    const before = { target: "frame", face: 0, level: 0 };
    let bound = { ...before } as {
      target: unknown;
      face: number;
      level: number;
    };
    const renderer = {
      coordinateSystem: WebGLCoordinateSystem,
      xr: { enabled: true },
      getRenderTarget: () => bound.target,
      getActiveCubeFace: () => bound.face,
      getActiveMipmapLevel: () => bound.level,
      setRenderTarget: (target: unknown, face = 0, level = 0) => {
        bound = { target, face, level };
      },
      render: () => {
        throw new Error("lost context");
      },
    };
    expect(() =>
      SkyBake.run(renderer as never, 16, SkyFrames.make(new Seeded(1))),
    ).toThrow("lost context");
    expect(bound).toEqual(before);
    expect(renderer.xr.enabled).toBe(true);
  });
});
