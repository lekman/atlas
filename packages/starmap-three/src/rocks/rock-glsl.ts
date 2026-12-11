import { GlslNoise } from "../backdrop/glsl-noise";

/**
 * The asteroid's shader, joined to three.js's standard material by
 * `RockMaterial`. Every name starts with `rk`. Per rock, from instanced
 * attributes: its mineral's colour and highlight; `aRock`, which holds a
 * seed, 1 for a rock with ore, and 1 for a crystal; and `aHit`, the way to
 * the spot a laser heats, in the rock's own space, and how hot it is.
 */
export class RockGlsl {
  /** Vertex attributes and varyings, after `<common>`. */
  static readonly VERTEX_PARS = /* glsl */ `
attribute float aOre;
attribute vec3 aMineral;
attribute vec3 aGlint;
attribute vec3 aRock;
attribute vec4 aHit;
varying vec3 vRkAt;
varying float vRkOre;
varying vec3 vRkMineral;
varying vec3 vRkGlint;
varying vec3 vRkRock;
varying vec4 vRkHit;
`;

  /** The values handed to the fragment half, after `<begin_vertex>`. */
  static readonly VERTEX = /* glsl */ `
  vRkAt = position;
  vRkOre = aOre;
  vRkMineral = aMineral;
  vRkGlint = aGlint;
  vRkRock = aRock;
  vRkHit = aHit;
`;

  /** Fragment declarations, after `<common>`: what is stone, what is vein, and how rough the stone is. */
  static readonly FRAGMENT_PARS = /* glsl */ `
varying vec3 vRkAt;
varying float vRkOre;
varying vec3 vRkMineral;
varying vec3 vRkGlint;
varying vec3 vRkRock;
varying vec4 vRkHit;
${GlslNoise.SOURCE}
float rkOre;
float rkHeight;
vec3 rkStone(vec3 p) {
  float broad = sf_fbm(p * 2.3, 4, 2.03, 0.5);
  // The finest grain fades where a pixel spans it, so a far rock does not speckle.
  float grain = mix(sf_fbm(p * 11.0, 3, 2.1, 0.55), 0.5, smoothstep(0.02, 0.07, length(fwidth(p))));
  float crack = sf_ridge(p * 3.1 + 4.0, 3);
  // Low ground lies in shade and gathers dust; high ground is worn pale.
  float high = smoothstep(0.72, 1.14, length(vRkAt));
  rkHeight = broad * 0.5 + grain * 0.35 - smoothstep(0.62, 0.9, crack) * 0.22;
  vec3 stone = mix(vec3(0.085, 0.074, 0.066), vec3(0.33, 0.29, 0.255), smoothstep(0.36, 0.64, broad));
  stone = mix(stone, vec3(0.20, 0.19, 0.20), smoothstep(0.5, 0.62, sf_noise(p * 1.1 + 31.0)) * 0.7);
  stone *= mix(0.5, 1.2, high) * mix(0.62, 1.3, grain);
  return stone * (1.0 - 0.6 * smoothstep(0.66, 0.9, crack));
}
// Veins of ore that run through the stone, in some places and not others.
float rkVein(vec3 p) {
  float line = sf_ridge(p * 1.7 + 11.0, 3);
  float where = smoothstep(0.47, 0.6, sf_noise(p * 1.25 + 23.0));
  return smoothstep(0.83, 0.89, line) * where;
}
vec3 rkBump(vec3 at, vec3 n, float height, float facing) {
  vec3 dx = dFdx(at);
  vec3 dy = dFdy(at);
  vec3 r1 = cross(dy, n);
  vec3 r2 = cross(n, dx);
  float det = dot(dx, r1) * facing;
  vec3 slope = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
  return normalize(abs(det) * n - slope);
}
`;

  /** The colour, in place of the colour map. */
  static readonly COLOUR = /* glsl */ `
  vec3 rkP = vRkAt + vRkRock.x * vec3(17.0, 5.0, 29.0);
  vec3 rkColour = rkStone(rkP);
  rkOre = max(vRkOre, rkVein(rkP) * vRkRock.y * (1.0 - vRkOre));
  vec3 rkMetal = vRkMineral * mix(0.75, 1.5, sf_noise(rkP * 9.0));
  diffuseColor.rgb = mix(rkColour, rkMetal, rkOre);
`;

  /** Ore is smooth, and stone is not. */
  static readonly ROUGHNESS =
    "  float roughnessFactor = mix(0.96, mix(0.34, 0.16, vRkRock.z), rkOre);";

  /** Metal ore is metal, crystal is not. */
  static readonly METALNESS =
    "  float metalnessFactor = rkOre * mix(0.55, 0.05, vRkRock.z);";

  /** The stone's small bumps, after the normal is known. They fade where a pixel spans them, so a far rock does not speckle. */
  static readonly NORMAL = /* glsl */ `
  vec3 rkSmooth = normal;
  float rkFine = 1.0 - smoothstep(0.006, 0.022, length(fwidth(vRkAt)));
  normal = rkBump(-vViewPosition, normal, rkHeight * 0.26 * (1.0 - rkOre) * rkFine, faceDirection);
`;

  /** The stone's fill light, the ore's shine, a crystal's inner light, and the spot a laser heats. */
  static readonly GLOW = /* glsl */ `
  {
    vec3 rkView = normalize(vViewPosition);
    float rkEdge = pow(1.0 - clamp(dot(rkSmooth, rkView), 0.0, 1.0), 2.5);
    vec3 rkAway = reflect(-rkView, rkSmooth);
    // A little light of its own keeps the far side of a rock readable.
    totalEmissiveRadiance += rkColour * (1.0 - rkOre) * (0.12 + 0.1 * rkEdge);
    // A made-up sky for metal to mirror, as the real one is too dark to show in it.
    float rkSheen = smoothstep(0.5, 0.74, sf_noise(rkAway * 2.6 + vRkRock.x));
    vec3 rkShine = vRkGlint * rkSheen * 0.4 + vRkMineral * 0.26;
    vec3 rkInner = vRkMineral * (0.16 + 0.75 * rkEdge) + vRkGlint * rkSheen * 0.22;
    totalEmissiveRadiance += rkOre * mix(rkShine, rkInner, vRkRock.z);
    float rkNear = smoothstep(0.90, 1.0, dot(normalize(vRkAt), vRkHit.xyz)) * vRkHit.w;
    float rkCrack = smoothstep(0.5, 0.8, sf_ridge(rkP * 6.0, 3));
    totalEmissiveRadiance += rkNear * mix(vec3(0.5, 0.24, 0.13), vec3(1.0, 0.86, 0.7), rkNear)
      * (0.16 + 0.75 * rkCrack * rkNear);
  }
`;
}
