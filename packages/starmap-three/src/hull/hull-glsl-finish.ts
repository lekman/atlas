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
  float wornK = 13.0 / max(vSfShip.y, 1.0);
  float streak = smoothstep(0.50, 0.82, sf_noise(vec3(p.xy, p.z * 0.14) * wornK + vSfShip.x * 5.0)) * sfCoarse;
  float chip = smoothstep(0.60, 0.74, sf_noise(p * wornK * 3.1 + vSfShip.x * 9.0)) * sfCoarse;
  sfPaint = band * (1.0 - sfSeam * 0.25) * (1.0 - sfEdge * 0.20) * (1.0 - chip * 0.30);
  base = mix(base, uSfHullDark, vSfMask.x * 0.75);
  base *= 1.0 - 0.86 * smoothstep(0.85, 1.0, vSfMask.x);
  base *= 1.0 - 0.30 * streak * (1.0 - sfPaint);
  base = mix(base, vSfBand.rgb * uSfBandLit, sfPaint);
  base = mix(base, uSfHullMetal, wear * 0.30 * (1.0 - sfPaint) * 0.72);

  float em = vSfMask.y;
  float bandShade = mix(1.0, 0.5, sfPanel) * mix(0.4, 1.0, clamp(vSfBand.a, 0.0, 1.0));
  vec3 emis = vSfBand.rgb * (sfPaint * uSfBand.w) * bandShade;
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
    float rowH = max(uSfWindowCell, vSfShip.y * 0.13);
    vec3 rc = p / vec3(rowH * 3.0, rowH, rowH * 3.0);
    vec3 rf = abs(fract(rc) - 0.5);
    float deckLit = step(0.40, sf_hash11(dot(floor(rc), vec3(7.0, 131.0, 311.0)) + vSfShip.x * 19.0));
    float deck = (1.0 - smoothstep(0.24, 0.32, rf.y)) * (1.0 - smoothstep(0.40, 0.46, max(rf.x, rf.z)));
    float rowRes = 1.0 - smoothstep(rowH * 0.22, rowH * 0.80, sfFoot);
    winMask = win * pane * mix(1.0, deck, rowRes);
    emis += uSfWindow * (winMask * lit * winI * 0.45 * mix(1.0, deckLit * 1.5, rowRes));
    base = mix(base, uSfGlass, winMask * 0.85);
    emis += uSfDrive * drive * (0.75 + 3.0 * vSfShip.z);
    emis += uSfWindow * (smoothstep(0.50, 0.56, em) * (1.0 - smoothstep(0.64, 0.70, em)) * 0.9);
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
