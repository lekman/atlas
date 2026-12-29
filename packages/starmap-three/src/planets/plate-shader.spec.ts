import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";
import { type Color, MeshStandardMaterial, ShaderLib } from "three";

import { PlateShader } from "./plate-shader";

describe("PlateShader", () => {
  it("joins three.js's standard fragment shader, with the sky light's pull to grey", () => {
    const target = { fragmentShader: ShaderLib.standard.fragmentShader };
    expect(PlateShader.patch(target)).toEqual([]);
    expect(target.fragmentShader).toContain(
      "ptNear = 1.0 - smoothstep(0.35, 1.3, ptFoot);",
    );
    expect(target.fragmentShader).toContain("iblIrradiance = mix(");
  });

  it("leaves a shader it cannot join as it was", () => {
    const target = { fragmentShader: "void main() {}" };
    expect(PlateShader.patch(target).length).toBeGreaterThan(0);
    expect(target.fragmentShader).toBe("void main() {}");
  });

  it("adds nothing from afar: every change is scaled by how near the camera is", () => {
    const code = PlateShader.FRAGMENT.map((hook) => hook.code).join("\n");
    expect(code).toContain(
      "ptHeight = (smoothstep(0.0, 0.45, ptD) + ptTone * 0.5) * ptNear;",
    );
    expect(code).toContain("* ptNear;\n  }");
    expect(code).toContain(", ptNear);");
  });

  it("lights ports in the galaxy's warm port colour, and lifts panels by the world's size", () => {
    const material = PlateShader.apply(
      new MeshStandardMaterial(),
      20,
      PLANET_COLOURS,
    );
    const target = {
      fragmentShader: ShaderLib.standard.fragmentShader,
      uniforms: {} as Record<string, { value: unknown }>,
    };
    material.onBeforeCompile(target as never, null as never);
    const port = target.uniforms.uPtPort?.value as Color | undefined;
    expect(port?.getHex()).toBe(PLANET_COLOURS.lights.portWarm);
    expect(target.uniforms.uPtLift?.value).toBeCloseTo(0.07, 12);
    expect(material.customProgramCacheKey()).toBe("atlas-plate-1");
    expect(material.userData.ownShader).toBe(true);
  });
});
