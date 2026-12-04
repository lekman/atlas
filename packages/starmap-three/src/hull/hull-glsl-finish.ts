/**
 * The hull's paint, lights and finish, ported from the second half of
 * `sfShadeHull` in Starfall's master hull shader (MIT, e01.ai), with
 * Atlas's own paint. Starfall paints a faction colour where the geometry's
 * mask says; Atlas paints one band in the ship's status colour, measured
 * along the hull from its middle toward the nose in hull radii, so it lands
 * in the same place on every class. The band mostly glows and takes little
 * from the light, so its hue holds from shadow to sun (see `BAND`). Windows and the drive glow are
 * neutral white: Starfall's amber windows, blue worklights, red and green
 * navigation lights and faction-coloured drives would each borrow a status
 * hue. Parts marked dark in the geometry, such as engine housings and
 * barrels, are darkened before the band is painted. Nothing flickers,
 * since motion on the map comes only from events.
 */
export class HullGlslFinish {
  /** `sfFinish(base)`, which sets the albedo, emission, roughness, metalness and cavity shading. */
  static readonly SOURCE = /* glsl */ `
void sfFinish(vec3 base) {
  vec3 p = vSfLocal;
  float bz = p.z / max(vSfShip.y, 1.0);
  float band = smoothstep(uSfBand.x - uSfBand.z, uSfBand.x, bz)
             * (1.0 - smoothstep(uSfBand.y, uSfBand.y + uSfBand.z, bz));
  float wear = clamp(sfSC.b * sfCoarse * 1.20 + sfCurv * 0.95 - 0.14, 0.0, 1.0);
  sfPaint = band * (1.0 - sfSeam * 0.25) * (1.0 - sfEdge * 0.20);
  base = mix(base, uSfHullDark, vSfMask.x * 0.75);
  base = mix(base, vSfBand.rgb * uSfBandLit, sfPaint);
  base = mix(base, uSfHullMetal, wear * 0.30 * (1.0 - sfPaint) * 0.72);

  float em = vSfMask.y;
  vec3 emis = vSfBand.rgb * (sfPaint * uSfBand.w);
  float winMask = 0.0;
  if (em > 0.04) {
    float win   = smoothstep(0.05, 0.14, em) * (1.0 - smoothstep(0.34, 0.44, em));
    float drive = smoothstep(0.74, 0.88, em);
    vec3 cell = floor(p / uSfWindowCell);
    float h  = sf_hash11(dot(cell, vec3(1.0, 113.0, 271.0)) + vSfShip.x * 311.0);
    float h2 = sf_hash11(h * 97.3 + 4.1);
    float runH = sf_hash11(dot(floor(p / (uSfWindowCell * 7.0)), vec3(3.0, 71.0, 157.0)) + vSfShip.x * 77.0);
    float winRes = 1.0 - smoothstep(uSfWindowCell * 0.30, uSfWindowCell * 1.20, sfFoot);
    float lit = mix(0.62, step(0.30, h) * step(0.20, runH), winRes);
    float winI = mix(0.45, 0.10 + 1.05 * h2 * h2, winRes);
    vec3 fc = abs(fract(p / uSfWindowCell + 0.5) - 0.5);
    float fcm = max(max(fc.x, fc.y), fc.z);
    float pane = mix(0.58, 1.0 - smoothstep(0.28, 0.40, fcm), winRes);
    winMask = win * pane;
    emis += uSfWindow * (winMask * lit * winI * 0.45);
    base = mix(base, uSfGlass, winMask * 0.85);
    emis += uSfDrive * drive;
  }
  sfEmissive = emis;

  float rough = clamp(roughness + (sfSC.r - SF_ROUGH_MEAN) * 1.05 * sfCoarse
                    + (sfMacroVal - 0.5) * 0.30 + vSfMask.w * 0.32, 0.04, 1.0);
  rough = mix(rough, 0.65, sfPaint * 0.9);
  rough = mix(rough, 1.0, sfGrime * 0.16);
  rough = min(rough, mix(rough, 0.09, sfEdge * 0.80 * (1.0 - sfPaint)));
  rough = mix(rough, 0.10, winMask * 0.85);
  float metal = clamp(metalness + vSfMask.z * 0.5 + (sfSC.g - 0.5) * 0.40 * sfCoarse, 0.0, 1.0);
  metal = mix(metal, 0.92, sfEdge * 0.60 * (1.0 - sfPaint));
  metal = mix(metal, 0.04, sfPaint * 0.9);
  metal = mix(metal, 0.0, winMask * 0.85);

  float ao = clamp(vSfBand.a, 0.0, 1.0);
  ao *= mix(1.0, 0.52, sfPanel * 0.85);
  ao *= mix(1.0, sfMacroAO, 0.90);
  ao *= mix(1.0, 0.82, sfGrime * 0.45);
  sfAO = ao;
  base *= mix(1.0, ao, 0.85 * (1.0 - sfPaint));

  sfAlbedo = max(base, vec3(0.0));
  sfRough = rough;
  sfMetal = metal;
}
`;
}
