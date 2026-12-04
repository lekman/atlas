import { GlslNoise } from "./glsl-noise";

/**
 * The nebula, as the fragment shader the sky cube is baked with. Adapted
 * from Starfall's `SKY_FRAG` bake pass (MIT, e01.ai): domain-warped fractal
 * noise, two colour masses either side of a gas disc, shock-front strands
 * in the masses' own colour on the edges of a dust lane, emission cores, and a galactic band with a
 * dark split. The dust lane is applied last, so the sky has true darks.
 *
 * It costs about 45 noise evaluations a pixel, which is why it runs once
 * into a cube and never per frame. Atlas leaves out Starfall's sun disc,
 * flare and distant galaxy, because every star on the map is a client's
 * system. Colours come in as uniforms with luminance 1, from
 * `NebulaPalette`, and the alpha channel carries cloud density for the
 * runtime detail.
 */
export class SkyBakeGlsl {
  /** How far below the horizon the gas disc sits, as a sine of elevation. */
  static readonly DISC = 0.3;

  /** The fragment shader. */
  static readonly FRAGMENT = /* glsl */ `
${GlslNoise.SOURCE}
uniform float uSeed;
uniform vec3 uUp;
uniform vec3 uWarm;
uniform vec3 uGalaxyNormal;
uniform vec3 uCoreA;
uniform vec3 uCoreB;
uniform vec3 uTeal;
uniform vec3 uBrown;
uniform vec3 uIndigo;
varying vec3 vDir;

void main() {
  vec3 d = normalize(vDir);
  float warpA = sf_fbm(d * 0.62 + 13.1, 3, 2.0, 0.55) * 2.0 - 1.0;
  float warpB = sf_fbm(d * 0.94 + 41.7, 3, 2.0, 0.55) * 2.0 - 1.0;
  float dl = dot(d, uUp) + warpA * 0.2 + ${SkyBakeGlsl.DISC.toFixed(3)};
  float az = dot(d, uWarm) + warpB * 0.105;
  float lz = dl / 0.16;
  float dz = dl / 0.22;
  float laneField = exp(-lz * lz);
  float gasField = 0.05 + 0.95 * exp(-dz * dz);
  float f = smoothstep(0.1, 0.9, clamp(0.5 + 0.95 * dl + 0.55 * az, 0.0, 1.0));

  vec3 p = d * 2.35 + uSeed;
  vec3 w = vec3(
    sf_fbm(p + vec3(0.0, 1.7, 4.2), 4, 2.05, 0.52),
    sf_fbm(p + vec3(5.2, 1.3, 2.8), 4, 2.05, 0.52),
    sf_fbm(p + vec3(3.1, 6.6, 1.1), 4, 2.05, 0.52)) * 2.0 - 1.0;
  vec3 q = p + w * 1.35;
  float base = sf_fbm(q, 6, 2.07, 0.53);
  float mid = sf_fbm(q * 1.85 + 11.3, 5, 2.11, 0.5);
  float fil = sf_ridge(q * 0.85 + 23.7, 5);
  float huge = sf_fbm(p * 0.42 + 7.9, 3, 2.0, 0.55);

  vec3 tint = mix(uTeal, uBrown, f);
  vec3 mass = tint * 0.37;
  vec3 deep = mix(uIndigo, uBrown, f) * 0.0145;
  float body = 0.72 + 0.34 * smoothstep(0.16, 0.86, base);
  float clump = 0.40 + 1.05 * smoothstep(0.26, 0.82, huge);
  float strand = smoothstep(0.44, 0.92, fil * (0.5 + 0.8 * mid));
  float deepMask = 0.35 + 0.75 * smoothstep(0.22, 0.9, base);
  strand *= 0.22 + 1.15 * 4.0 * laneField * (1.0 - laneField);
  float core = pow(max(dot(d, uCoreA), 0.0), 30.0)
             + 0.6 * pow(max(dot(d, uCoreB), 0.0), 70.0);
  core *= 0.25 + 0.75 * base;

  vec3 emis = mass * gasField * clump * body * 2.1;
  emis += tint * 0.71 * strand * clump * gasField * 0.3;
  emis += uTeal * 0.37 * core * 0.85;
  float lane = smoothstep(0.55, 0.92, sf_ridge(q * 1.45 + 41.0, 4));
  lane *= smoothstep(0.28, 0.66, huge);
  emis *= 1.0 - (0.55 + 0.28 * laneField) * lane;
  vec3 col = deep * deepMask + emis;

  float bh = dot(d, uGalaxyNormal);
  float band = exp(-bh * bh * 46.0) * (0.55 + 0.75 * sf_fbm(d * 3.6 + 17.0, 4, 2.1, 0.5));
  float split = bh - 0.01 * (sf_fbm(d * 6.0 + 31.0, 3, 2.0, 0.5) * 2.0 - 1.0);
  band *= 1.0 - 0.72 * exp(-split * split * 900.0);
  col += uIndigo * 0.032 * band;

  float laneThick = laneField * (0.66 + 0.34 * smoothstep(0.2, 0.82, huge));
  col *= 1.0 - 0.965 * laneThick;
  col += deep * 0.22 * (1.0 - 0.5 * laneThick);

  float dens = clamp((0.35 + 0.65 * clump) * smoothstep(0.2, 0.88, base) * gasField
                     + 0.55 * strand * clump, 0.0, 1.0);
  dens *= (1.0 - 0.6 * lane) * (1.0 - 0.92 * laneField);
  gl_FragColor = vec4(col, dens);
}
`;
}
