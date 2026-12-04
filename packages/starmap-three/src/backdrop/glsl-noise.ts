/**
 * Noise for the sky shaders, as GLSL. Adapted from Starfall's `GLSL_NOISE`
 * (MIT, e01.ai): a sine-free gradient hash, so it neither costs
 * transcendental instructions nor bands far from the origin, then gradient
 * noise, fractal noise in layers (`sf_fbm`) and ridged noise for filaments
 * and dust lanes (`sf_ridge`). Every function returns 0 to 1.
 */
export class GlslNoise {
  /** The GLSL source, to paste above a shader's `main`. */
  static readonly SOURCE = /* glsl */ `
float sf_hash11(float p) {
  p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p);
}
vec3 sf_hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0;
}
float sf_noise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dot(sf_hash33(i + vec3(0,0,0)), f - vec3(0,0,0)),
                     dot(sf_hash33(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
                 mix(dot(sf_hash33(i + vec3(0,1,0)), f - vec3(0,1,0)),
                     dot(sf_hash33(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
             mix(mix(dot(sf_hash33(i + vec3(0,0,1)), f - vec3(0,0,1)),
                     dot(sf_hash33(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
                 mix(dot(sf_hash33(i + vec3(0,1,1)), f - vec3(0,1,1)),
                     dot(sf_hash33(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z) * 0.5 + 0.5;
}
float sf_fbm(vec3 p, int oct, float lac, float gain) {
  float a = 0.5, s = 0.0, n = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= oct) break;
    s += a * sf_noise(p); n += a; p *= lac; a *= gain;
  }
  return s / max(n, 1e-4);
}
float sf_ridge(vec3 p, int oct) {
  float a = 0.5, s = 0.0, n = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= oct) break;
    float v = 1.0 - abs(sf_noise(p) * 2.0 - 1.0);
    s += a * v * v; n += a; p *= 2.03; a *= 0.5;
  }
  return s / max(n, 1e-4);
}
`;
}
