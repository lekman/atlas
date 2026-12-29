/**
 * The land worlds as `Surfaces` paints them, on the graphics card: dunes,
 * red dust, canopy and the settled world. Each reads the same noise at the
 * same scales and thresholds as the painter, so it is the same world, with
 * edges one pixel soft at any distance instead of one texel hard. Each
 * also gives a height, for the relief that catches the light, and where
 * its towns glow.
 */
export class SurfaceGlslLands {
  /** `plDesert`, `plDust`, `plJungle` and `plSettled`: a point on the unit sphere to its surface. */
  static readonly SOURCE = /* glsl */ `
PlSurface plDesert(vec3 d) {
  float n = plField(d * 2.2, plFoot * 2.2, 5, 5);
  float h = plRelief;
  float warp = plField(d * 3.0, plFoot * 3.0, 3, 3);
  float crest = 1.0 - smoothstep(0.30, 0.85, plFoot * 46.0 / 6.2832);
  float dunes = mix(0.5, 0.5 + 0.5 * sin(d.y * 46.0 + warp * 14.0), crest);
  float ripple = 1.0 - smoothstep(0.30, 0.85, plFoot * 420.0 / 6.2832);
  float fine = sin(d.y * 420.0 + warp * 130.0 + n * 40.0) * ripple;
  vec3 c = plRamp(n * 0.86 + dunes * 0.1 + fine * 0.006, 0.0);
  float rock = 1.0 - plStep(0.4, plField(d * 1.3 + vec3(5.0, 0.0, 0.0), plFoot * 1.3, 3, 6));
  c = mix(c, uPlTint[0], rock * 0.45);
  float towns = plField(d * 16.0 + vec3(3.0, 0.0, 0.0), plFoot * 16.0, 2, 4);
  float lights = plTown(d, plStep(0.5, n), towns, 0.76) * 0.8;
  return PlSurface(c, lights, h * 0.45 + dunes * 0.05 + fine * 0.002 + rock * 0.03, 0.0);
}
PlSurface plDust(vec3 d) {
  float n = plField(d * 2.4, plFoot * 2.4, 5, 5);
  float h = plRelief;
  vec3 c = plRamp(n, 1.0);
  float basalt = 1.0 - plStep(0.42, plField(d * 1.1 + vec3(3.0, 0.0, 0.0), plFoot * 1.1, 3, 6));
  c = mix(c, uPlTint[0], basalt * 0.5);
  float cap = plCap(d, 0.9);
  c = mix(c, uPlTint[3], cap);
  float towns = plField(d * 18.0 + vec3(8.0, 0.0, 0.0), plFoot * 18.0, 2, 4);
  float lights = plTown(d, 1.0 - plStep(0.6, abs(d.y)), towns, 0.79) * 0.7 * (1.0 - cap);
  return PlSurface(c, lights, h - basalt * 0.04 + cap * 0.05, cap * 0.35);
}
PlSurface plJungle(vec3 d) {
  float n = plField(d * 2.6, plFoot * 2.6, 5, 5);
  float h = plRelief;
  float land = plStep(0.46, n);
  vec3 sea = mix(uPlTint[0], uPlTint[1], clamp(n / 0.46, 0.0, 1.0));
  float cover;
  vec3 c = plClouds(d, mix(sea, plRamp(n, 2.0), land), 0.75, 3.1, cover);
  return PlSurface(c, 0.0, mix(0.46, h, land) + cover * 0.05, (1.0 - land) * (1.0 - cover));
}
PlSurface plSettled(vec3 d) {
  float n = plField(d * 2.1, plFoot * 2.1, 5, 5);
  float h = plRelief;
  float land = plStep(0.5, n);
  vec3 sea = mix(uPlTint[0], uPlTint[1], clamp(n / 0.5, 0.0, 1.0));
  float cap = plCap(d, 0.88);
  float cover;
  vec3 c = plClouds(d, mix(mix(sea, plRamp(n, 3.0), land), uPlTint[3], cap), 0.8, 3.1, cover);
  float coast = land * (1.0 - plStep(0.62, n)) * (1.0 - plStep(0.8, abs(d.y)));
  float zone = coast * plStep(0.5, plField(d * 3.0 + vec3(9.0, 0.0, 0.0), plFoot * 3.0, 3, 5));
  float towns = plField(d * 20.0, plFoot * 20.0, 2, 4);
  float lights = plTown(d, zone, towns, 0.6) * (1.0 - cover * 0.85);
  return PlSurface(c, lights, mix(0.5, h, land) + cover * 0.05, (1.0 - land) * (1.0 - cover) * (1.0 - cap));
}
`;
}
