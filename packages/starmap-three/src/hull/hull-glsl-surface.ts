/**
 * The hull's bare surface, ported from `sfShadeHull` in Starfall's master
 * hull shader (MIT, e01.ai). It reads the plating at three scales in the
 * hull's own metres: 48-metre armour blocks that never fade, 6-metre plates,
 * and a fine tier for bolts and welds. Each finer tier fades as one pixel
 * grows past its size, so nothing shimmers. Plate tiles grow with the hull,
 * slower than the hull does. A slow noise splits the hull into quiet armour
 * and busy machinery, and only the busy parts get grime and bolts. Edges are
 * found from how fast the normal turns, plus the baked lip, and are lifted
 * and polished.
 */
export class HullGlslSurface {
  /** `sfSurface()`, which sets the triplanar state and returns the bare albedo. */
  static readonly SOURCE = /* glsl */ `
float sfSeam, sfMacroVal, sfPlateMix, sfGrime, sfPanel, sfCurv, sfMacroAO;
vec4  sfSC;

vec3 sfSurface(vec3 diffuseIn) {
  vec3  p    = vSfLocal;
  vec3  n    = normalize(vSfNormalL);
  float seed = vSfShip.x;
  vec3 w = pow(abs(n), vec3(6.0));
  sfW = w / max(w.x + w.y + w.z, 1e-4);
  vec3 s = sign(n) + vec3(1e-6);
  float tileK = clamp(pow(max(vSfShip.y, 1.0) / 40.0, 0.55), 1.0, 5.0);
  float macroTile = uSfMacroTile * tileK;
  float coarseTile = uSfTile * tileK;
  float fineTile = uSfFineTile * tileK;
  vec3 pm = p / macroTile + seed * 3.137;
  vec3 pc = p / coarseTile;
  vec3 pf = p / fineTile;
  sfUxM = vec2(pm.z * s.x, pm.y); sfUyM = vec2(pm.x * s.y, pm.z); sfUzM = vec2(pm.x * -s.z, pm.y);
  sfUxC = vec2(pc.z * s.x, pc.y); sfUyC = vec2(pc.x * s.y, pc.z); sfUzC = vec2(pc.x * -s.z, pc.y);
  sfUxF = vec2(pf.z * s.x, pf.y); sfUyF = vec2(pf.x * s.y, pf.z); sfUzF = vec2(pf.x * -s.z, pf.y);

  sfFoot = max(max(fwidth(p.x), fwidth(p.y)), fwidth(p.z));
  sfFine   = 1.0 - smoothstep(fineTile * 0.16, fineTile * 0.75, sfFoot);
  sfCoarse = 1.0 - smoothstep(coarseTile * 0.22, coarseTile * 1.10, sfFoot);

  vec4 dM = sfTri(uSfMacro,  sfUxM, sfUyM, sfUzM);
  vec4 dC = sfTri(uSfDetail, sfUxC, sfUyC, sfUzC);
  sfSC    = sfTri(uSfSurface, sfUxC, sfUyC, sfUzC);
  vec4 dF = vec4(0.5);
  if (sfFine > 0.003) dF = sfTri(uSfDetail, sfUxF, sfUyF, sfUzF);
  sfSeam = dM.r; sfMacroVal = dM.g; sfMacroAO = dM.a;

  sfBusy = smoothstep(0.40, 0.62, sf_noise(p * 0.011 + seed * 19.0));
  float detailAmt = mix(0.22, 1.0, sfBusy);
  sfPanel = max(sfSeam, max(dC.r * sfCoarse, dF.r * sfFine * 0.55 * detailAmt));
  float plateRaw = mix(dC.g, dC.g * (0.86 + 0.28 * dF.g), sfFine * detailAmt);
  sfPlateMix = mix(0.5, plateRaw, sfCoarse * mix(0.34, 1.0, sfBusy));
  sfGrime = dC.b * sfCoarse * detailAmt;
  float rivet = mix(dC.a, max(dC.a, dF.a), sfFine) * sfCoarse * detailAmt;

  sfCurv = clamp(length(fwidth(n)) / max(sfFoot, 1e-5) * 0.16, 0.0, 1.0);
  sfEdge = clamp(max(sfCurv, max(dM.b, sfSC.b * sfCoarse * 0.60)), 0.0, 1.0);

  vec3 base = diffuseIn * uSfBaseTint;
  base *= mix(1.0, mix(0.62, 1.32, sfMacroVal), mix(0.34, 1.0, sfBusy));
  base *= mix(0.86, 1.14, sfPlateMix);
  base = mix(base, uSfHullDark, sfPanel * 0.62);
  base = mix(base, base * 0.68, sfGrime * 0.55);
  base *= mix(1.0, 1.06, rivet * 0.5);
  base *= 1.0 + sfEdge * 0.35;
  return base;
}
`;
}
