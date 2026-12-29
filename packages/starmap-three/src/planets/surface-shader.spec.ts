import { describe, expect, it } from "bun:test";

import { PLANET_COLOURS } from "@atlas/starmap";
import { MeshStandardMaterial, ShaderLib, type Vector3 } from "three";

import { Disposal } from "../disposal";
import { Painter } from "./painter";
import { RampLut } from "./ramp-lut";
import { SurfaceShader } from "./surface-shader";
import { Textures } from "./textures";

const shader = () => ({
  vertexShader: ShaderLib.standard.vertexShader,
  fragmentShader: ShaderLib.standard.fragmentShader,
  uniforms: {} as Record<string, { value: unknown }>,
});
const SHAPE = {
  design: "settled",
  seed: 12345,
  radius: 8.5,
  textureWidth: 512,
} as const;

describe("SurfaceShader", () => {
  it("patches three.js's standard shader, with the sky light's pull to grey", () => {
    const target = shader();
    expect(SurfaceShader.patch(target)).toEqual([]);
    expect(target.fragmentShader).toContain("plSurface(plD)");
    expect(target.fragmentShader).toContain("iblIrradiance = mix(");
    expect(target.vertexShader).toContain("vPlAt = position;");
  });

  it("leaves a shader it cannot join as it was", () => {
    const target = {
      vertexShader: "void main() {}",
      fragmentShader: "void main() {}",
    };
    expect(SurfaceShader.patch(target).length).toBeGreaterThan(0);
    expect(target.fragmentShader).toBe("void main() {}");
  });

  it("hands the shader the seed, the colours and the size, and one program to each design", () => {
    const material = SurfaceShader.apply(
      new MeshStandardMaterial(),
      SHAPE,
      PLANET_COLOURS,
    );
    const target = shader();
    material.onBeforeCompile(target as never, null as never);
    expect(target.uniforms.uPlSeed?.value).toBe(12345);
    expect(target.uniforms.uPlRamps?.value).toBe(
      RampLut.texture(PLANET_COLOURS),
    );
    expect(
      target.uniforms.uPlTint?.value as Vector3[] | undefined,
    ).toHaveLength(4);
    const shape = Object(target.uniforms.uPlShape).value as Vector3;
    expect(shape.x).toBeCloseTo((Math.PI * 2) / 512, 12);
    expect([shape.y, shape.z]).toEqual([8.5, 0]);
    expect(material.defines?.PL_DESIGN).toBe(3);
    expect(material.customProgramCacheKey()).toBe("atlas-surface-1-3");
    expect(material.userData.ownShader).toBe(true);
    const ice = SurfaceShader.apply(
      new MeshStandardMaterial(),
      { ...SHAPE, design: "ice" },
      PLANET_COLOURS,
    );
    expect(ice.customProgramCacheKey()).not.toBe(
      material.customProgramCacheKey(),
    );
  });

  it("marks a habitat's strip, which keeps its lights on and takes the hull's colour at its rims", () => {
    const strip = SurfaceShader.apply(
      new MeshStandardMaterial(),
      { ...SHAPE, strip: true },
      PLANET_COLOURS,
    );
    const target = shader();
    strip.onBeforeCompile(target as never, null as never);
    expect(strip.defines?.PL_STRIP).toBe("");
    expect(Object(target.uniforms.uPlShape).value.z).toBe(1);
    expect(strip.customProgramCacheKey()).toBe("atlas-surface-1-3-strip");
  });

  it("gives each design the painter's colours, as sRGB from 0 to 1", () => {
    const { surface } = PLANET_COLOURS;
    expect(SurfaceShader.tints("settled", PLANET_COLOURS)).toEqual([
      surface.seaDeep,
      surface.seaShallow,
      surface.cloud,
      surface.cap,
    ]);
    expect(SurfaceShader.tints("ice", PLANET_COLOURS)[0]).toBe(surface.crack);
  });

  it("is freed with its planet, and leaves the shared ramp table", () => {
    const material = SurfaceShader.apply(
      Textures.surface(Painter.sphere("settled", 3, 64, PLANET_COLOURS), {
        roughness: 0.9,
      }),
      SHAPE,
      PLANET_COLOURS,
    );
    const freed: string[] = [];
    material.addEventListener("dispose", () => freed.push("material"));
    material.map?.addEventListener("dispose", () => freed.push("map"));
    RampLut.texture(PLANET_COLOURS).addEventListener("dispose", () =>
      freed.push("ramps"),
    );
    Disposal.material(material);
    expect(freed.sort()).toEqual(["map", "material"]);
  });
});
