/**
 * The ice, sea and gas worlds as `Waters` paints them, on the graphics
 * card, with the same noise, scales and thresholds as the painter. The
 * ice gains hairline cracks between its old ones, the sea its surf line,
 * and the giant finer eddies in its bands. `plSurface` picks the design
 * the material was built for.
 */
export class SurfaceGlslWaters {
  /** `plIce`, `plOcean`, `plGas`, and `plSurface`, which calls the design named by `PL_DESIGN`. */
  static readonly SOURCE = /* glsl */ `
PlSurface plIce(vec3 d) {
  float k = plField(d * 5.0 + vec3(2.0, 0.0, 0.0), plFoot * 5.0, 4, 5);
  float crack = 1.0 - plStep(0.012, abs(k - 0.5));
  float h = plField(d * 21.0 + vec3(4.0, 0.0, 0.0), plFoot * 21.0, 3, 3);
  float hair = (1.0 - plStep(0.006, abs(h - 0.5))) * (1.0 - smoothstep(0.30, 0.85, plFoot * 42.0));
  float n = plField(d * 3.0, plFoot * 3.0, 5, 5);
  float relief = plRelief;
  vec3 c = mix(plRamp(n, 4.0), uPlTint[0], max(crack, hair * 0.6));
  return PlSurface(c, 0.0, relief * 0.5 - crack * 0.06 - hair * 0.02, 0.55 * (1.0 - crack));
}
PlSurface plOcean(vec3 d) {
  float n = plField(d * 2.0, plFoot * 2.0, 5, 5);
  float h = plRelief;
  float land = plStep(0.66, n);
  vec3 sea = mix(uPlTint[0], uPlTint[1], clamp(n / 0.66, 0.0, 1.0));
  float cover;
  vec3 c = plClouds(d, mix(sea, plRamp(n, 5.0), land), 0.9, 2.6, cover);
  return PlSurface(c, 0.0, mix(0.66, h, land) + cover * 0.05, (1.0 - land) * (1.0 - cover));
}
PlSurface plGas(vec3 d) {
  float band = d.y * 6.5 + (plField(d * 1.6, plFoot * 1.6, 4, 6) - 0.5) * 2.4;
  float seen = 1.0 - smoothstep(0.30, 0.85, plFoot * 6.5 * 2.3 / 6.2832);
  float t = mix(0.5, 0.5 + 0.5 * sin(band * 2.3), seen) * 0.8
          + plField(vec3(d.x * 5.0, d.y * 9.0, d.z * 5.0), plFoot * 9.0, 3, 5) * 0.2;
  return PlSurface(plRamp(t, 6.0), 0.0, 0.0, 0.0);
}
PlSurface plSurface(vec3 d) {
#if PL_DESIGN == 0
  return plDesert(d);
#elif PL_DESIGN == 1
  return plDust(d);
#elif PL_DESIGN == 2
  return plJungle(d);
#elif PL_DESIGN == 3
  return plSettled(d);
#elif PL_DESIGN == 4
  return plIce(d);
#elif PL_DESIGN == 5
  return plOcean(d);
#else
  return plGas(d);
#endif
}
`;
}
