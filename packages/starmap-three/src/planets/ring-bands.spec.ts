import { describe, expect, it } from "bun:test";

import { DoubleSide, ShaderLib } from "three";

import { HullGlslHooks } from "../hull/hull-glsl-hooks";
import { RingBands } from "./ring-bands";

describe("RingBands", () => {
  it("joins three.js's basic material at steps it still has", () => {
    const { vertexShader, fragmentShader } = ShaderLib.basic;
    expect(
      HullGlslHooks.apply(vertexShader, RingBands.HOOKS.vertex).missing,
    ).toEqual([]);
    expect(
      HullGlslHooks.apply(fragmentShader, RingBands.HOOKS.fragment).missing,
    ).toEqual([]);
  });

  it("keeps the rings one translucent sheet seen from both sides, as they were", () => {
    const material = RingBands.material(0xb9a27a, 13, 19);
    expect(material.color.getHex()).toBe(0xb9a27a);
    expect([
      material.opacity,
      material.transparent,
      material.depthWrite,
      material.side,
    ]).toEqual([0.28, true, false, DoubleSide]);
  });

  it("bands the sheet between its inner and outer radius, with a gap and soft edges", () => {
    const material = RingBands.material(0xb9a27a, 13, 19);
    const target = {
      ...ShaderLib.basic,
      uniforms: {} as Record<string, { value: unknown }>,
    };
    material.onBeforeCompile(target as never, null as never);
    expect(target.uniforms.uRingSpan?.value).toEqual([13, 19]);
    expect(target.vertexShader).toContain("vRingAt = length(position.xy);");
    expect(target.fragmentShader).toContain("abs(ringT - 0.58) - 0.022");
    expect(target.fragmentShader).toContain("diffuseColor.a *=");
    expect(material.customProgramCacheKey()).toBe("atlas-ring-bands-1");
  });

  it("drops its finest bands where a pixel is wider than they are", () => {
    const code = RingBands.HOOKS.fragment.map((hook) => hook.code).join("\n");
    expect(code).toContain(
      "float ringFine = 1.0 - smoothstep(0.004, 0.012, ringFoot);",
    );
  });
});
