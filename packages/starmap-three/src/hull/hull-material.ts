import {
  Color,
  MeshStandardMaterial,
  Vector3,
  Vector4,
  type WebGLProgramParametersWithUniforms,
} from "three";

import { SkyLight } from "../sky-light";
import { BAND } from "./band-colour";
import { HullGlslHooks } from "./hull-glsl-hooks";
import { HullTextures } from "./hull-textures";

const linear = (hex: number) => new Color(hex);

/**
 * Starfall's hull colours (MIT, e01.ai), with the glass and window glow made
 * neutral: Starfall's blue-black glass and amber cabin light sit in the
 * watching and needs-you hue families.
 */
const COLOURS = {
  base: 0xc9c6bd,
  dark: 0x4a4d52,
  metal: 0x8d8f92,
  glass: 0x111213,
  window: 0xd9d9d9,
} as const;

let shared: MeshStandardMaterial | null = null;
let warned = false;

/**
 * The master hull material, ported from Starfall's `createHullMaterial`
 * (MIT, e01.ai): a standard material extended through `onBeforeCompile`, so
 * three.js still does the lighting, the sky's reflections and the tone
 * mapping. One material serves every ship and compiles to one program; the
 * band's colour, the seed and the hull's radius come per ship from
 * instanced attributes.
 */
export class HullMaterial {
  /** The one hull material every ship shares, made on first use. */
  static shared(): MeshStandardMaterial {
    shared ??= HullMaterial.create();
    return shared;
  }

  /** A new hull material, lit by the sky once `SkyLight` gives it the environment map. */
  static create(): MeshStandardMaterial {
    const set = HullTextures.get();
    const material = new MeshStandardMaterial({
      color: COLOURS.base,
      roughness: 0.3,
      metalness: 0.56,
      dithering: true,
    });
    const uniforms = {
      uSfDetail: { value: set.detail },
      uSfNormalTex: { value: set.normal },
      uSfSurface: { value: set.surface },
      uSfMacro: { value: set.macro },
      uSfMacroNrm: { value: set.macroNormal },
      uSfTile: { value: set.tile },
      uSfFineTile: { value: set.tile * 0.16 },
      uSfMacroTile: { value: set.macroTile },
      uSfHullDark: { value: linear(COLOURS.dark) },
      uSfHullMetal: { value: linear(COLOURS.metal) },
      uSfGlass: { value: linear(COLOURS.glass) },
      uSfWindow: { value: linear(COLOURS.window) },
      uSfDrive: { value: new Vector3(0.35, 0.35, 0.35) },
      uSfBaseTint: { value: new Vector3(0.72, 0.742, 0.792) },
      uSfBand: {
        value: new Vector4(BAND.start, BAND.end, BAND.soft, BAND.glow),
      },
      uSfBandLit: { value: BAND.lit },
      uSfWindowCell: { value: 1.55 },
    };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      const missing = HullMaterial.patch(shader);
      // A newer three.js may rename a step; the hull then draws as plain standard material, and says so once.
      if (missing.length && !warned) {
        warned = true;
        console.warn(`Hull material: three.js has no ${missing.join(", ")}`);
      }
    };
    material.customProgramCacheKey = () => "atlas-hull-1";
    material.userData = { shared: true, ownShader: true };
    return material;
  }

  /**
   * Applies the hull's changes and the sky light's pull to grey; returns the
   * steps three.js no longer has. The changes depend on each other, as the
   * colour step calls functions the declarations add, so when any step is
   * missing none is applied and the hull draws as plain standard material.
   */
  static patch(
    shader: Pick<
      WebGLProgramParametersWithUniforms,
      "vertexShader" | "fragmentShader"
    >,
  ): string[] {
    const vertex = HullGlslHooks.apply(
      shader.vertexShader,
      HullGlslHooks.VERTEX,
    );
    const fragment = HullGlslHooks.apply(
      shader.fragmentShader,
      HullGlslHooks.FRAGMENT,
    );
    const missing = [...vertex.missing, ...fragment.missing];
    if (!missing.length) {
      shader.vertexShader = vertex.source;
      shader.fragmentShader = fragment.source;
    }
    SkyLight.pull(shader);
    return missing;
  }
}
