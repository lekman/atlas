/**
 * The hull shader's vertex half, as Starfall's master hull shader writes it
 * (MIT, e01.ai). Per ship, from instanced attributes: the band's colour, a
 * seed, the hull's radius in metres, and `aLive`: how far its close-up
 * fittings have risen and how hard its engines burn. Per vertex: the mask
 * that marks windows, drive glow and finish, the baked cavity shading, and
 * for a fitting `aSink`, the way down to where it hides in the hull until
 * its ship comes near (a hull's own vertices have none, and stay). The
 * fragment half shades in the hull's own space, in metres, so the plating
 * stays welded to the hull as it turns and scales.
 */
export class HullGlslVertex {
  /** Attributes and varyings, after `<common>`. */
  static readonly PARS = /* glsl */ `
attribute vec3  aBand;
attribute float aSeed;
attribute float aHullR;
attribute vec4  aMask;
attribute float aAO;
varying vec3  vSfLocal;
varying vec3  vSfNormalL;
varying vec3  vSfTanX;
varying vec3  vSfTanY;
varying vec4  vSfMask;
varying vec4  vSfBand;
varying vec3  vSfShip;
`;

  /**
   * What the close-up fittings add, after `<common>`: per ship `aLive`, how
   * far its fittings have risen and how hard its engines burn, and per
   * vertex `aSink`, the way down to where a fitting hides in the hull.
   */
  static readonly CLOSE = /* glsl */ `
attribute vec2  aLive;
attribute vec4  aSink;
`;

  /** The hull's own normal, after `<beginnormal_vertex>`. */
  static readonly NORMAL = /* glsl */ `
  vSfNormalL = objectNormal;
`;

  /**
   * The hull's x and y axes in view space, after `<defaultnormal_vertex>`, so
   * the fragment half can turn a normal from the hull's space into view
   * space. The instance's scale is taken out, so the axes stay unit length.
   */
  static readonly BASIS = /* glsl */ `
  mat3 sfObjRot = mat3(1.0);
  #ifdef USE_INSTANCING
    mat3 sfIm = mat3(instanceMatrix);
    sfIm[0] = normalize(sfIm[0]); sfIm[1] = normalize(sfIm[1]); sfIm[2] = normalize(sfIm[2]);
    sfObjRot = sfIm;
  #endif
  vSfTanX = normalize(normalMatrix * (sfObjRot * vec3(1.0, 0.0, 0.0)));
  vSfTanY = normalize(normalMatrix * (sfObjRot * vec3(0.0, 1.0, 0.0)));
`;

  /** The hull's own position and the per-ship values, after `<begin_vertex>`. */
  static readonly LOCAL = /* glsl */ `
  vSfLocal = transformed;
  transformed += aSink.xyz * (1.0 - smoothstep(aSink.w, aSink.w + 0.5, aLive.x));
  vSfMask  = aMask;
  vSfBand  = vec4(aBand, aAO);
  vSfShip  = vec3(aSeed, aHullR, aLive.y);
`;
}
