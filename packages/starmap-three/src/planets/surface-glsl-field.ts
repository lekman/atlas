/**
 * The painter's noise, on the graphics card. `plField` is `Noise.field`
 * step for step (the same integer hash, the same layers), so a point on a
 * planet gets the value the painter gave it and every continent stays
 * where it was. The painter stops at the layers a texture has room for;
 * here `more` finer layers follow, each half as strong, so a coast keeps
 * its shape and gains inlets as the camera nears. A layer finer than a
 * pixel fades to its mean, so nothing shimmers from afar. Each call also
 * leaves `plRelief`, the same field without the layers under four pixels
 * wide, for the height: the light then models hills, not pixel noise.
 */
export class SurfaceGlslField {
  /** The noise, the ramps and the edge helpers, for above a fragment shader's `main`. */
  static readonly SOURCE = /* glsl */ `
uniform int uPlSeed;
uniform sampler2D uPlRamps;
uniform vec3 uPlTint[4];
uniform vec3 uPlCity;
uniform vec3 uPlAir;
uniform vec3 uPlShape;
varying vec3 vPlAt;

struct PlSurface { vec3 colour; float lights; float height; float gloss; };
float plFoot;
float plRelief;

float plHash(ivec3 c) {
  uint n = (uint(c.x) * 374761393u) ^ (uint(c.y) * 668265263u) ^ (uint(c.z) * 1440662683u) ^ uint(uPlSeed);
  n = (n ^ (n >> 13u)) * 1274126177u;
  return float(n ^ (n >> 16u)) / 4294967296.0;
}
float plValue(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  vec3 u = f * f * (3.0 - 2.0 * f);
  ivec3 c = ivec3(i);
  float a = mix(mix(plHash(c), plHash(c + ivec3(1, 0, 0)), u.x),
                mix(plHash(c + ivec3(0, 1, 0)), plHash(c + ivec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(plHash(c + ivec3(0, 0, 1)), plHash(c + ivec3(1, 0, 1)), u.x),
                mix(plHash(c + ivec3(0, 1, 1)), plHash(c + ivec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
float plField(vec3 p, float foot, int octaves, int more) {
  float amplitude = 0.5, frequency = 1.0, sum = 0.0, total = 0.0, hills = 0.0;
  for (int i = 0; i < octaves + more; i++) {
    float seen = 1.0 - smoothstep(0.30, 0.85, foot * frequency);
    float v = 0.5;
    if (seen > 0.0)
      v = plValue(vec3(p.x * frequency + float(i) * 17.1, p.y * frequency, p.z * frequency)) - 0.5;
    else v = 0.0;
    float broad = 1.0 - smoothstep(0.07, 0.24, foot * frequency);
    if (i < octaves) total += amplitude;
    sum += amplitude * v * seen;
    hills += amplitude * v * broad;
    amplitude *= 0.5;
    frequency *= 2.03;
  }
  plRelief = 0.5 + hills / total;
  return 0.5 + sum / total;
}
vec3 plRamp(float t, float row) {
  return texture2D(uPlRamps, vec2(t, (row + 0.5) / 8.0)).rgb;
}
float plStep(float edge, float x) {
  float w = max(fwidth(x) * 0.75, 1e-5);
  return smoothstep(edge - w, edge + w, x);
}
vec3 plClouds(vec3 d, vec3 c, float amount, float scale, out float cover) {
  float k = plField(vec3(d.x * scale + 11.0, d.y * scale * 1.6, d.z * scale), plFoot * scale * 1.6, 4, 4);
  cover = clamp((k - 0.56) * 6.0, 0.0, 1.0) * amount;
  return mix(c, uPlTint[2], cover);
}
float plCap(vec3 d, float limit) {
  return plStep(limit + 0.07 * (plField(d * 4.0, plFoot * 4.0, 3, 4) - 0.5), abs(d.y));
}
float plTown(vec3 d, float zone, float field, float edge) {
  float town = smoothstep(edge - 0.05, edge + 0.12, field);
  float districts = 1.0 - smoothstep(0.30, 0.85, plFoot * 61.0);
  float blocks = 1.0 - smoothstep(0.30, 0.85, plFoot * 233.0);
  float streets = 1.0 - smoothstep(0.30, 0.85, plFoot * 610.0);
  float points = smoothstep(0.56, 0.80, plValue(d * 233.0 + 9.1)) * 0.7
               + smoothstep(0.60, 0.84, plValue(d * 610.0 + 3.7)) * streets;
  float roads = 1.0 - smoothstep(0.0, 0.03, abs(plValue(d * 97.0 + 5.3) - 0.5));
  float fineLit = (points + roads * 0.45) * (0.5 + 2.6 * town);
  float midLit = (0.25 + 1.5 * smoothstep(0.45, 0.80, plValue(d * 61.0 + 1.3))) * (0.3 + 1.2 * town);
  float farLit = 0.2 + 0.9 * town;
  return zone * town * mix(mix(farLit, midLit, districts), fineLit, blocks);
}
`;
}
