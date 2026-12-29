import { describe, expect, it } from "bun:test";

import { ShaderLib } from "three";

import { HullGlslHooks } from "../hull/hull-glsl-hooks";
import { SURFACE_SHADER, SurfaceGlslHooks } from "./surface-glsl-hooks";

describe("SurfaceGlslHooks", () => {
  it("joins three.js's standard material at steps it still has", () => {
    const { vertexShader, fragmentShader } = ShaderLib.standard;
    expect(
      HullGlslHooks.apply(vertexShader, SurfaceGlslHooks.VERTEX).missing,
    ).toEqual([]);
    const fragment = HullGlslHooks.apply(
      fragmentShader,
      SurfaceGlslHooks.FRAGMENT,
    );
    expect(fragment.missing).toEqual([]);
    expect(fragment.source).toContain("plHere = plSurface(plD);");
  });

  it("mirrors the point in x, as three.js wraps the painted texture, so both surfaces show the same world", () => {
    const code = SurfaceGlslHooks.FRAGMENT.map((hook) => hook.code).join("\n");
    expect(code).toContain(
      "vec3 plD = normalize(vPlAt) * vec3(-1.0, 1.0, 1.0);",
    );
  });

  it("adds to the painted surface and replaces none of three.js's steps", () => {
    for (const hook of [
      ...SurfaceGlslHooks.VERTEX,
      ...SurfaceGlslHooks.FRAGMENT,
    ])
      expect(hook.replaces).toBeUndefined();
  });

  it("takes over from the painted texture only once a texel is wider than a pixel", () => {
    const code = SurfaceGlslHooks.FRAGMENT.map((hook) => hook.code).join("\n");
    expect(code).toContain(
      "plNear = 1.0 - smoothstep(uPlShape.x * 0.9, uPlShape.x * 2.6, plFoot);",
    );
    expect(code).toContain(
      "mix(diffuseColor.rgb, sRGBTransferEOTF(vec4(plHere.colour, 1.0)).rgb, plNear)",
    );
  });

  it("puts town lights out in sunlight, except on a habitat's strip", () => {
    const code = SurfaceGlslHooks.FRAGMENT.map((hook) => hook.code).join("\n");
    expect(code).toContain(
      `max(uPlShape.z, 1.0 - smoothstep(0.0, ${SURFACE_SHADER.dusk.toFixed(2)}, plSun))`,
    );
    expect(code).toContain("#ifdef PL_STRIP");
  });

  it("keeps its strengths in a sane range", () => {
    expect(SURFACE_SHADER.relief).toBeGreaterThan(0);
    expect(SURFACE_SHADER.relief).toBeLessThan(1);
    expect(SURFACE_SHADER.sea).toBeLessThan(0.55);
    expect(SURFACE_SHADER.glow).toBe(0.7);
  });
});
