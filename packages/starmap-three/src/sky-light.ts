// biome-ignore-all lint/suspicious/useIterableCallbackReturn: baseline in architecture.json
import {
  type Material,
  MeshStandardMaterial,
  type Object3D,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";

/**
 * How strongly the sky lights a planet or a ship, and how much of its colour
 * the light keeps. The baked sky is dark, kept under the bloom threshold, so
 * its environment map is scaled up until a planet's night side shows its
 * design. The colour is pulled three quarters of the way to grey: at full
 * strength the sky's dust brown turns the cool grey hull toward the blocked
 * red, and its teal toward the watching blue.
 */
export const SKY_LIGHT = { intensity: 1.5, saturation: 0.25 } as const;

/** The standard-material step that adds the sky's light, after which its colour is pulled toward grey. */
const STEP = "#include <lights_fragment_maps>";
const PULL = `${STEP}
#ifdef USE_ENVMAP
  iblIrradiance = mix(vec3(dot(iblIrradiance, vec3(0.2126, 0.7152, 0.0722))), iblIrradiance, ${SKY_LIGHT.saturation.toFixed(2)});
  radiance = mix(vec3(dot(radiance, vec3(0.2126, 0.7152, 0.0722))), radiance, ${SKY_LIGHT.saturation.toFixed(2)});
#endif`;

/** The standard materials on one object, however many it has. */
const standard = (object: Object3D): MeshStandardMaterial[] => {
  const material = (object as { material?: Material | Material[] }).material;
  const all = Array.isArray(material) ? material : material ? [material] : [];
  return all.filter((m) => m instanceof MeshStandardMaterial);
};

/**
 * Lights planets and ships from the sky, as Starfall (MIT, e01.ai) lights
 * its hulls: their standard materials take the environment map baked from
 * the nebula, so a planet's night side and a ship's shadowed flank take a
 * little of the sky's teal and indigo, not black. The stars' point lights
 * still give the key light. Task rocks, belts and rubble keep the ambient
 * light alone: their warm stone under the dust brown turned rust.
 */
export class SkyLight {
  /** Lights every standard material under `root` from `environment`, or takes the sky light away with null. */
  static light(root: Object3D, environment: Texture | null): void {
    root.traverse((object) => {
      for (const material of standard(object)) {
        if (material.envMap === environment) continue;
        // Adding or removing a map changes the shader, so it is built again.
        if (!material.envMap !== !environment) material.needsUpdate = true;
        material.envMap = environment;
        material.envMapIntensity = SKY_LIGHT.intensity;
        // A material with a shader of its own, such as the hull, pulls the light itself.
        if (material.userData.ownShader) continue;
        material.onBeforeCompile = SkyLight.pull;
        material.customProgramCacheKey = () => "atlas-sky-light";
      }
    });
  }

  /**
   * Takes `environment` off every standard material under `root` and in
   * `also` that still holds it, as its scene goes, so no shared material
   * keeps a texture that is about to be freed. A material another scene has
   * since lit from its own sky keeps that sky.
   */
  static release(
    root: Object3D,
    environment: Texture | null,
    also: readonly MeshStandardMaterial[] = [],
  ): void {
    if (!environment) return;
    const materials = new Set(also);
    root.traverse((object) =>
      standard(object).forEach((m) => materials.add(m)),
    );
    for (const material of materials)
      if (material.envMap === environment) {
        material.envMap = null;
        material.needsUpdate = true;
      }
  }

  /** Pulls the sky's light toward grey in a standard material's shader. */
  static pull(
    shader: Pick<WebGLProgramParametersWithUniforms, "fragmentShader">,
  ): void {
    shader.fragmentShader = shader.fragmentShader.replace(STEP, PULL);
  }
}
