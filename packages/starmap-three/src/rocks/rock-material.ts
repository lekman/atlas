import {
  MeshStandardMaterial,
  type WebGLProgramParametersWithUniforms,
} from "three";

import { type Hook, HullGlslHooks } from "../hull/hull-glsl-hooks";
import { RockGlsl } from "./rock-glsl";

const VERTEX: readonly Hook[] = [
  { step: "#include <common>", code: RockGlsl.VERTEX_PARS },
  { step: "#include <begin_vertex>", code: RockGlsl.VERTEX },
];

const FRAGMENT: readonly Hook[] = [
  { step: "#include <common>", code: RockGlsl.FRAGMENT_PARS },
  { step: "#include <map_fragment>", code: RockGlsl.COLOUR, replaces: true },
  {
    step: "#include <roughnessmap_fragment>",
    code: RockGlsl.ROUGHNESS,
    replaces: true,
  },
  {
    step: "#include <metalnessmap_fragment>",
    code: RockGlsl.METALNESS,
    replaces: true,
  },
  { step: "#include <normal_fragment_maps>", code: RockGlsl.NORMAL },
  { step: "#include <emissivemap_fragment>", code: RockGlsl.GLOW },
];

let shared: MeshStandardMaterial | null = null;

/**
 * The material every asteroid shares: a standard material whose shader
 * paints stone, veins of ore, and the spot a laser heats. A rock with none
 * of the instanced attributes, as in a belt, reads them as zero and draws
 * as plain stone.
 */
export class RockMaterial {
  /** The one rock material, made on first use. */
  static shared(): MeshStandardMaterial {
    if (shared) return shared;
    shared = new MeshStandardMaterial({ roughness: 0.96, dithering: true });
    shared.onBeforeCompile = (shader) => void RockMaterial.patch(shader);
    shared.customProgramCacheKey = () => "atlas-rock-1";
    shared.userData = { shared: true, ownShader: true };
    return shared;
  }

  /** Adds the rock's shader to the standard one; returns the steps three.js no longer has, and then adds nothing. */
  static patch(
    shader: Pick<
      WebGLProgramParametersWithUniforms,
      "vertexShader" | "fragmentShader"
    >,
  ): string[] {
    const vertex = HullGlslHooks.apply(shader.vertexShader, VERTEX);
    const fragment = HullGlslHooks.apply(shader.fragmentShader, FRAGMENT);
    const missing = [...vertex.missing, ...fragment.missing];
    if (!missing.length) {
      shader.vertexShader = vertex.source;
      shader.fragmentShader = fragment.source;
    }
    return missing;
  }
}
