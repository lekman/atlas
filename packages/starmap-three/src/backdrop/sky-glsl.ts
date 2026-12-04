import { GlslNoise } from "./glsl-noise";

/**
 * The sky as drawn each frame. Adapted from Starfall's `SKY_VERT` and the
 * runtime half of its `SKY_FRAG` (MIT, e01.ai). The fragment shader samples
 * the baked cube, adds fine filaments where there is gas, so zooming never
 * shows the cube's texels, then shapes the light: a power curve about a
 * pivot digs the voids out, and a ceiling keeps the sky far under the
 * bloom threshold, so only stars, ships and beams glow.
 */
export class SkyGlsl {
  /** The vertex shader, shared with the bake: the sphere sits on the camera, so the offset to a vertex is the view direction. */
  static readonly VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vDir = world.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

  /** The runtime fragment shader. `uTone` is pivot, contrast, gain and ceiling; `uSaturation` pulls the colour toward grey, since the tone curve's toe saturates dark colours. */
  static readonly FRAGMENT = /* glsl */ `
${GlslNoise.SOURCE}
uniform samplerCube uSky;
uniform float uSeed;
uniform int uDetail;
uniform vec3 uFilament;
uniform vec4 uTone;
uniform float uSaturation;
varying vec3 vDir;

void main() {
  vec3 d = normalize(vDir);
  vec4 sky = textureCube(uSky, d);
  vec3 col = sky.rgb;
  float dens = sky.a;
  if (uDetail > 0) {
    vec3 fp = d * 11.0 + uSeed;
    float fine = sf_fbm(fp, uDetail, 2.3, 0.5);
    float sharp = sf_ridge(fp * 2.4 + 3.0, 3);
    col *= mix(1.0, 0.58 + 0.88 * fine, dens);
    col += uFilament * 0.13 * dens * dens * pow(sharp, 3.0);
  }
  float light = max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 1e-5);
  col = mix(vec3(light), col, uSaturation);
  float shaped = pow(light / uTone.x, uTone.y) * uTone.x * uTone.z;
  col *= min(shaped, uTone.w) / light;
  col += (sf_hash11(dot(gl_FragCoord.xy, vec2(0.0173, 0.0331))) - 0.5) * 0.002;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
}
