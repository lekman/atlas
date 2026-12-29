import type { PlanetColours } from "@atlas/starmap";
import {
  Color,
  type MeshStandardMaterial,
  type WebGLProgramParametersWithUniforms,
} from "three";

import { type Hook, HullGlslHooks } from "../hull/hull-glsl-hooks";
import { SkyLight } from "../sky-light";

/** The painted hull texture's size, in texels: the shader lays its panels out on them. */
const TEXELS = "vec2(256.0, 128.0)";

const FRAGMENT: readonly Hook[] = [
  {
    step: "#include <common>",
    code: /* glsl */ `
uniform vec3 uPtPort;
uniform float uPtLift;
float ptNear;
float ptHeight;
float ptPort;
float ptHash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.y);
}`,
  },
  {
    step: "#include <map_fragment>",
    code: /* glsl */ `
  {
    vec2 ptAt = vMapUv * ${TEXELS};
    vec2 ptW = fwidth(ptAt);
    float ptFoot = max(ptW.x, ptW.y);
    ptNear = 1.0 - smoothstep(0.35, 1.3, ptFoot);
    vec2 ptG = ptAt / vec2(6.0, 4.0);
    ptG.x += step(0.5, fract(floor(ptG.y) * 0.5)) * 0.5;
    vec2 ptF = fract(ptG);
    vec2 ptEdge = min(ptF, 1.0 - ptF) * vec2(6.0, 4.0);
    float ptD = min(ptEdge.x, ptEdge.y);
    float ptTone = ptHash(floor(ptG));
    float ptGroove = 1.0 - smoothstep(0.0, 0.16 + ptFoot, ptD);
    ptHeight = (smoothstep(0.0, 0.45, ptD) + ptTone * 0.5) * ptNear;
    diffuseColor.rgb *= mix(1.0, (0.78 + 0.44 * ptTone) * (1.0 - 0.55 * ptGroove), ptNear);
    vec2 ptC = ptAt * vec2(0.5, 1.0);
    vec2 ptPane = abs(fract(ptC) - 0.5);
    float ptLit = step(0.955, ptHash(floor(ptC) + 31.0)) * step(0.5, ptHash(floor(ptC * vec2(0.125, 0.5)) + 7.0));
    ptPort = ptLit * (1.0 - smoothstep(0.26, 0.34, ptPane.x)) * (1.0 - smoothstep(0.14, 0.2, ptPane.y)) * ptNear;
  }`,
  },
  {
    step: "#include <normal_fragment_maps>",
    code: /* glsl */ `
  {
    float ptH = ptHeight * uPtLift;
    vec3 ptSx = dFdx(-vViewPosition);
    vec3 ptSy = dFdy(-vViewPosition);
    vec3 ptR1 = cross(ptSy, normal);
    vec3 ptR2 = cross(normal, ptSx);
    float ptDet = dot(ptSx, ptR1);
    normal = normalize(abs(ptDet) * normal - sign(ptDet) * (dFdx(ptH) * ptR1 + dFdy(ptH) * ptR2));
  }`,
  },
  {
    step: "#include <emissivemap_fragment>",
    code: "  totalEmissiveRadiance += uPtPort * ptPort;",
  },
];

/**
 * Gives the plated hull of a habitat or a station its close-up. The
 * painted texture is 256 texels wide, so near the camera its plates are
 * blurred slabs and its ports soft smears. Once a texel is wider than a
 * pixel this shader lays brick-bonded panels over it, each with its own
 * tone and a groove round it that catches the light, and sharp small
 * ports in the galaxy's warm port colour. From afar it adds nothing. The
 * hash is Dave Hoskins's hash without sine (MIT), as `GlslNoise` uses; the
 * relief follows three.js's own bump mapping (MIT).
 */
export class PlateShader {
  /** The fragment shader's changes. */
  static readonly FRAGMENT = FRAGMENT;

  /** Adds the close-up to a painted hull `material` on a world of `radius`, and returns it. */
  static apply(
    material: MeshStandardMaterial,
    radius: number,
    colours: PlanetColours,
  ): MeshStandardMaterial {
    const uniforms = {
      uPtPort: { value: new Color(colours.lights.portWarm) },
      uPtLift: { value: radius * 0.0035 },
    };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      PlateShader.patch(shader);
    };
    material.customProgramCacheKey = () => "atlas-plate-1";
    material.userData = { ...material.userData, ownShader: true };
    return material;
  }

  /** Adds the plating and the sky light's pull to grey; returns the steps three.js no longer has, and then adds nothing. */
  static patch(
    shader: Pick<WebGLProgramParametersWithUniforms, "fragmentShader">,
  ): string[] {
    const { source, missing } = HullGlslHooks.apply(
      shader.fragmentShader,
      FRAGMENT,
    );
    if (missing.length) return missing;
    shader.fragmentShader = source;
    SkyLight.pull(shader);
    return missing;
  }
}
