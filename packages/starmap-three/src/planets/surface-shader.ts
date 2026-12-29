import type { PlanetColours } from "@atlas/starmap";
import {
  Color,
  type MeshStandardMaterial,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from "three";

import { HullGlslHooks } from "../hull/hull-glsl-hooks";
import { SkyLight } from "../sky-light";
import { RampLut } from "./ramp-lut";
import { SurfaceGlslHooks } from "./surface-glsl-hooks";
import type { SphereDesign } from "./surfaces";

/** What the shader needs to know of the surface it draws. */
export interface SurfaceShape {
  design: SphereDesign;
  seed: number;
  /** The planet's radius, in the scene's units. */
  radius: number;
  /** How wide the painted texture is, in texels round the planet. */
  textureWidth: number;
  /** Whether this is a ring habitat's inner strip, not a sphere. */
  strip?: boolean;
}

type Shader = Pick<
  WebGLProgramParametersWithUniforms,
  "vertexShader" | "fragmentShader"
>;

/**
 * Gives a painted surface its close-up: the shader that works the design
 * out again for each pixel once the painted texture runs out of texels,
 * so coasts, clouds and town lights stay sharp however near the camera
 * comes, the land catches the light, and towns glow only on the night
 * side. One program serves all planets of a design; the seed, the
 * colours and the size come as uniforms.
 */
export class SurfaceShader {
  /** The four colours a design's shader mixes in besides its ramp: dark or deep, shallow, cloud, cap or rim. */
  static tints(design: SphereDesign, colours: PlanetColours): number[] {
    const s = colours.surface;
    const first: Record<SphereDesign, readonly [number, number]> = {
      desert: [s.darkRock, s.darkRock],
      dust: [s.basalt, s.basalt],
      jungle: [s.jungleSeaDeep, s.jungleSeaShallow],
      settled: [s.seaDeep, s.seaShallow],
      ice: [s.crack, s.crack],
      ocean: [s.oceanDeep, s.oceanShallow],
      "gas-giant": [s.rings, s.rings],
    };
    return [...first[design], s.cloud, s.cap];
  }

  /** Adds the close-up shader to a painted surface's `material`, and returns it. */
  static apply(
    material: MeshStandardMaterial,
    shape: SurfaceShape,
    colours: PlanetColours,
  ): MeshStandardMaterial {
    const tints = SurfaceShader.tints(shape.design, colours);
    if (shape.strip) tints[3] = colours.surface.hull;
    // Tints stay in sRGB, 0 to 1: the painter mixes its colours there, and so does the shader.
    const srgb = (colour: number) =>
      new Vector3(
        (colour >> 16) & 255,
        (colour >> 8) & 255,
        colour & 255,
      ).divideScalar(255);
    const span = shape.strip ? Math.PI * 3.2 : Math.PI * 2;
    const uniforms = {
      uPlSeed: { value: shape.seed | 0 },
      uPlRamps: { value: RampLut.texture(colours) },
      uPlTint: { value: tints.map(srgb) },
      uPlCity: { value: new Color(colours.lights.city) },
      uPlAir: { value: new Color(colours.looks[shape.design].air ?? 0) },
      uPlShape: {
        value: new Vector3(
          span / shape.textureWidth,
          shape.radius,
          shape.strip ? 1 : 0,
        ),
      },
    };
    const design = RampLut.row(shape.design);
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      SurfaceShader.patch(shader);
    };
    material.defines = { ...material.defines, PL_DESIGN: design };
    if (shape.strip) material.defines.PL_STRIP = "";
    material.customProgramCacheKey = () =>
      `atlas-surface-1-${design}${shape.strip ? "-strip" : ""}`;
    material.userData = { ...material.userData, ownShader: true };
    return material;
  }

  /** Adds the surface's changes and the sky light's pull to grey; returns the steps three.js no longer has, and then adds nothing. */
  static patch(shader: Shader): string[] {
    const vertex = HullGlslHooks.apply(
      shader.vertexShader,
      SurfaceGlslHooks.VERTEX,
    );
    const fragment = HullGlslHooks.apply(
      shader.fragmentShader,
      SurfaceGlslHooks.FRAGMENT,
    );
    const missing = [...vertex.missing, ...fragment.missing];
    if (missing.length) return missing;
    shader.vertexShader = vertex.source;
    shader.fragmentShader = fragment.source;
    SkyLight.pull(shader);
    return missing;
  }
}
