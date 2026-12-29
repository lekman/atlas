import { HullGlslFinish } from "./hull-glsl-finish";
import { HullGlslPars } from "./hull-glsl-pars";
import { HullGlslSurface } from "./hull-glsl-surface";
import { HullGlslVertex } from "./hull-glsl-vertex";

/** One change to a three.js shader: the step it follows or replaces, and the code. */
export interface Hook {
  step: string;
  code: string;
  /** Whether the code replaces the step, rather than following it. */
  replaces?: boolean;
}

const include = (name: string) => `#include <${name}>`;

/**
 * A little light of the hull's own, as the rocks have: a flat share of its
 * colour and more toward its outline. A ship is lit by one star, and its
 * metal takes little from the dark sky, so without this a hull seen from
 * its shadowed side drew as a dark tube with no form.
 */
export const FILL = { flat: 0.05, rim: 0.12 } as const;

/**
 * Where the hull shader joins three.js's standard material, as Starfall's
 * master hull shader joins it (MIT, e01.ai). The surface is worked out in
 * place of the colour map, then handed to the roughness, metalness, normal,
 * emission and cavity steps. Two of Starfall's steps are kept as they are:
 * specular anti-aliasing, which widens the highlight where the normal
 * changes within a pixel so glossy plating does not sparkle, and cavity
 * shading that dims reflections in crevices. Starfall's damage, dissolve,
 * selection rim and distance haze are left out: the map has no battle, and
 * at map scale the haze would wash every hull.
 */
export class HullGlslHooks {
  /** The vertex shader's changes. */
  static readonly VERTEX: readonly Hook[] = [
    {
      step: include("common"),
      code: `${HullGlslVertex.PARS}${HullGlslVertex.CLOSE}`,
    },
    { step: include("beginnormal_vertex"), code: HullGlslVertex.NORMAL },
    { step: include("defaultnormal_vertex"), code: HullGlslVertex.BASIS },
    { step: include("begin_vertex"), code: HullGlslVertex.LOCAL },
  ];

  /** The fragment shader's changes. */
  static readonly FRAGMENT: readonly Hook[] = [
    {
      step: include("common"),
      code: `${HullGlslPars.SOURCE}${HullGlslSurface.SOURCE}${HullGlslFinish.SOURCE}`,
    },
    {
      step: include("map_fragment"),
      replaces: true,
      code: "  sfFinish(sfSurface(diffuseColor.rgb));\n  diffuseColor.rgb = sfAlbedo;",
    },
    {
      step: include("roughnessmap_fragment"),
      replaces: true,
      code: "  float roughnessFactor = sfRough;",
    },
    {
      step: include("metalnessmap_fragment"),
      replaces: true,
      code: "  float metalnessFactor = sfMetal;",
    },
    {
      step: include("normal_fragment_maps"),
      code: /* glsl */ `
  {
    vec3 sfObjN = sfTriNormal(normalize(vSfNormalL), 0.90, 0.85 * sfCoarse, 0.75 * sfFine);
    vec3 tX = normalize(vSfTanX);
    vec3 tY = normalize(vSfTanY);
    normal = normalize(tX * sfObjN.x + tY * sfObjN.y + cross(tX, tY) * sfObjN.z) * faceDirection;
  }`,
    },
    {
      step: include("lights_physical_fragment"),
      code: /* glsl */ `
  {
    vec3  sfDN  = fwidth(normal);
    float sfA   = material.roughness * material.roughness;
    sfA = sqrt(clamp(sfA * sfA + 0.72 * dot(sfDN, sfDN), 0.0, 1.0));
    material.roughness = max(material.roughness, sqrt(sfA));
  }`,
    },
    {
      step: include("emissivemap_fragment"),
      code: /* glsl */ `
  {
    float sfRim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
    totalEmissiveRadiance += sfEmissive + sfAlbedo * sfAO * (${FILL.flat.toFixed(3)} + ${FILL.rim.toFixed(3)} * sfRim);
  }`,
    },
    {
      step: include("aomap_fragment"),
      code: /* glsl */ `
  {
    float sfNV = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    reflectedLight.indirectDiffuse  *= sfAO;
    reflectedLight.indirectSpecular *= sfSpecOcclusion(sfNV, sfAO, roughnessFactor);
    reflectedLight.directSpecular   *= mix(1.0, sfAO, 0.55);
  }`,
    },
  ];

  /** `source` with every hook applied, and the steps it could not find. */
  static apply(
    source: string,
    hooks: readonly Hook[],
  ): { source: string; missing: string[] } {
    const missing: string[] = [];
    let out = source;
    for (const hook of hooks) {
      if (!out.includes(hook.step)) {
        missing.push(hook.step);
        continue;
      }
      const code = hook.replaces ? hook.code : `${hook.step}\n${hook.code}`;
      out = out.replace(hook.step, code);
    }
    return { source: out, missing };
  }
}
