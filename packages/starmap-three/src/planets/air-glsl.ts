/**
 * The shader of a planet's shell of air. It glows at the rim, as it did,
 * and now knows where the star is: the sunlit limb is bright with a thin
 * hard edge, the night limb keeps a faint line, and the glow fades across
 * the terminator. The star is read from three.js's own point lights, so
 * the shell needs no position handed to it and allocates nothing.
 */
export class AirGlsl {
  /** The vertex shader: the normal, the way to the camera and the place, in view space. */
  static readonly VERTEX = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

  /** The fragment shader: the rim glow, scaled by how much of the star's light reaches this part of the shell. */
  static readonly FRAGMENT = /* glsl */ `
precision highp float;
#include <common>
#include <lights_pars_begin>
uniform vec3 uCol;
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  vec3 n = normalize(vN);
  float rim = 1.0 - clamp(dot(n, normalize(vV)), 0.0, 1.0);
  float f = pow(rim, 3.0);
  float day = 0.0;
#if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
    vec3 toStar = pointLights[i].position - vP;
    float reach = pointLights[i].distance;
    if (reach > 0.0 && length(toStar) > reach) continue;
    day = max(day, smoothstep(-0.30, 0.45, dot(n, normalize(toStar))));
  }
#else
  day = 1.0;
#endif
  float shade = (0.14 + 0.86 * day) * (1.0 + 1.5 * pow(rim, 7.0) * day);
  gl_FragColor = vec4(uCol * f * 0.9 * shade, f);
}`;
}
