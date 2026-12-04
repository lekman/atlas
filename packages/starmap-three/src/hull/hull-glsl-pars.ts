import { GlslNoise } from "../backdrop/glsl-noise";
import { ROUGH_MEAN } from "./plate-bake";

/**
 * The hull shader's fragment declarations, from Starfall's master hull
 * shader (MIT, e01.ai): the textures and tile sizes, the varyings, the
 * state the surface pass hands to three.js's later steps, and the
 * triplanar helpers. Triplanar means each texture is read three times,
 * once along each of the hull's axes, and blended by how much the surface
 * faces that axis, so the plating needs no UV layout.
 */
export class HullGlslPars {
  /** Declarations and helpers, after `<common>`. */
  static readonly SOURCE = /* glsl */ `
uniform sampler2D uSfDetail;
uniform sampler2D uSfNormalTex;
uniform sampler2D uSfSurface;
uniform sampler2D uSfMacro;
uniform sampler2D uSfMacroNrm;
uniform float uSfTile;
uniform float uSfFineTile;
uniform float uSfMacroTile;
uniform vec3  uSfHullDark;
uniform vec3  uSfHullMetal;
uniform vec3  uSfGlass;
uniform vec3  uSfWindow;
uniform vec3  uSfBaseTint;
uniform vec4  uSfBand;
uniform float uSfBandLit;
uniform vec3  uSfDrive;
uniform float uSfWindowCell;

varying vec3  vSfLocal;
varying vec3  vSfNormalL;
varying vec3  vSfTanX;
varying vec3  vSfTanY;
varying vec4  vSfMask;
varying vec4  vSfBand;
varying vec2  vSfShip;

${GlslNoise.SOURCE}

const float SF_ROUGH_MEAN = ${ROUGH_MEAN.toFixed(4)};

vec3  sfAlbedo;
vec3  sfEmissive;
float sfRough;
float sfMetal;
float sfAO;
float sfEdge;
float sfPaint;
vec3  sfW;
vec2  sfUxM, sfUyM, sfUzM;
vec2  sfUxC, sfUyC, sfUzC;
vec2  sfUxF, sfUyF, sfUzF;
float sfFine;
float sfCoarse;
float sfBusy;
float sfFoot;

vec4 sfTri(sampler2D t, vec2 ux, vec2 uy, vec2 uz) {
  return texture2D(t, ux) * sfW.x + texture2D(t, uy) * sfW.y + texture2D(t, uz) * sfW.z;
}

vec3 sfTriNormal(vec3 n, float kM, float kC, float kF) {
  vec3 nx = texture2D(uSfNormalTex, sfUxC).xyz * 2.0 - 1.0;
  vec3 ny = texture2D(uSfNormalTex, sfUyC).xyz * 2.0 - 1.0;
  vec3 nz = texture2D(uSfNormalTex, sfUzC).xyz * 2.0 - 1.0;
  nx.xy *= kC; ny.xy *= kC; nz.xy *= kC;
  nx.xy += (texture2D(uSfMacroNrm, sfUxM).xy * 2.0 - 1.0) * kM;
  ny.xy += (texture2D(uSfMacroNrm, sfUyM).xy * 2.0 - 1.0) * kM;
  nz.xy += (texture2D(uSfMacroNrm, sfUzM).xy * 2.0 - 1.0) * kM;
  if (kF > 0.003) {
    nx.xy += (texture2D(uSfNormalTex, sfUxF).xy * 2.0 - 1.0) * kF;
    ny.xy += (texture2D(uSfNormalTex, sfUyF).xy * 2.0 - 1.0) * kF;
    nz.xy += (texture2D(uSfNormalTex, sfUzF).xy * 2.0 - 1.0) * kF;
  }
  nx = vec3(nx.xy + n.zy, abs(nx.z) * n.x);
  ny = vec3(ny.xy + n.xz, abs(ny.z) * n.y);
  nz = vec3(nz.xy + n.xy, abs(nz.z) * n.z);
  return normalize(nx.zyx * sfW.x + ny.xzy * sfW.y + nz.xyz * sfW.z);
}

float sfSpecOcclusion(float dotNV, float ao, float rough) {
  return clamp(pow(dotNV + ao, exp2(-16.0 * rough - 1.0)) - 1.0 + ao, 0.0, 1.0);
}
`;
}
