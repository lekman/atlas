import type { Hook } from "../hull/hull-glsl-hooks";
import { SurfaceGlslField } from "./surface-glsl-field";
import { SurfaceGlslLands } from "./surface-glsl-lands";
import { SurfaceGlslWaters } from "./surface-glsl-waters";

const include = (name: string) => `#include <${name}>`;

/**
 * How strongly the surface shader shapes a planet: `relief` is how tall
 * its land stands against its radius, for the light only (the sphere stays
 * a sphere); `sea` is how smooth open water is, so it glints; `dusk` is how
 * little sunlight a town needs to see before its lights go out; `glow` is
 * the strength of those lights, as the painted ones had; `haze` is how
 * much of the air's colour the sunlit limb takes.
 */
export const SURFACE_SHADER = {
  relief: 0.42,
  sea: 0.3,
  dusk: 0.07,
  glow: 0.7,
  haze: 0.42,
} as const;

/**
 * Where the surface shader joins three.js's standard material. From afar
 * a planet draws from its painted texture, as before. As the camera nears
 * and a texel grows past a pixel, the shader works the surface out again
 * for that pixel (see `SurfaceGlslField`) and takes over: `uPlShape` holds
 * the texel's size on the unit sphere, the planet's radius, and 1 when the
 * surface is a ring habitat's strip, which keeps its lights on by day.
 * three.js wraps a texture round a sphere with x running the other way
 * from the painter's, so the point is mirrored in x before the shader
 * reads it: the worked-out surface then lies exactly over the painted one.
 */
export class SurfaceGlslHooks {
  /** The vertex shader's changes: the point on the planet, handed to the fragment shader. */
  static readonly VERTEX: readonly Hook[] = [
    { step: include("common"), code: "varying vec3 vPlAt;" },
    { step: include("begin_vertex"), code: "  vPlAt = position;" },
  ];

  /** The fragment shader's changes. */
  static readonly FRAGMENT: readonly Hook[] = [
    {
      step: include("common"),
      code: `${SurfaceGlslField.SOURCE}${SurfaceGlslLands.SOURCE}${SurfaceGlslWaters.SOURCE}
float plNear;
PlSurface plHere;`,
    },
    {
      step: include("map_fragment"),
      code: /* glsl */ `
  {
#ifdef PL_STRIP
    float plTurn = vMapUv.x * 6.2831853;
    vec3 plD = vec3(cos(plTurn) * 1.6, vMapUv.y * 0.65, sin(plTurn) * 1.6);
#else
    vec3 plD = normalize(vPlAt) * vec3(-1.0, 1.0, 1.0);
#endif
    plFoot = sqrt(length(dFdx(plD)) * length(dFdy(plD)));
    plNear = 1.0 - smoothstep(uPlShape.x * 0.9, uPlShape.x * 2.6, plFoot);
    plHere = plSurface(plD);
#ifdef PL_STRIP
    float plRim = plStep(0.45, abs(vMapUv.y - 0.5));
    plHere.colour = mix(plHere.colour, uPlTint[3], plRim);
    plHere.lights *= 1.0 - plRim;
#endif
    diffuseColor.rgb = mix(diffuseColor.rgb, sRGBTransferEOTF(vec4(plHere.colour, 1.0)).rgb, plNear);
  }`,
    },
    {
      step: include("roughnessmap_fragment"),
      code: `  roughnessFactor = mix(roughnessFactor, ${SURFACE_SHADER.sea.toFixed(2)}, plHere.gloss * plNear);`,
    },
    {
      step: include("normal_fragment_maps"),
      code: /* glsl */ `
  {
    float plH = plHere.height * uPlShape.y * ${SURFACE_SHADER.relief.toFixed(3)} * plNear;
    vec3 plSx = dFdx(-vViewPosition);
    vec3 plSy = dFdy(-vViewPosition);
    vec3 plR1 = cross(plSy, normal);
    vec3 plR2 = cross(normal, plSx);
    float plDet = dot(plSx, plR1);
    vec3 plGrad = sign(plDet) * (dFdx(plH) * plR1 + dFdy(plH) * plR2);
    normal = normalize(abs(plDet) * normal - plGrad);
  }`,
    },
    {
      step: include("emissivemap_fragment"),
      code: `  totalEmissiveRadiance = mix(totalEmissiveRadiance, uPlCity * (plHere.lights * ${SURFACE_SHADER.glow.toFixed(2)}), plNear);`,
    },
    {
      step: include("aomap_fragment"),
      code: /* glsl */ `
  {
    float plSun = dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722))
                / max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.02);
    totalEmissiveRadiance *= max(uPlShape.z, 1.0 - smoothstep(0.0, ${SURFACE_SHADER.dusk.toFixed(2)}, plSun));
#ifndef PL_STRIP
    float plLimb = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);
    reflectedLight.directDiffuse += uPlAir * (plLimb * ${SURFACE_SHADER.haze.toFixed(2)} * clamp(plSun * 2.0, 0.0, 1.0));
#endif
  }`,
    },
  ];
}
