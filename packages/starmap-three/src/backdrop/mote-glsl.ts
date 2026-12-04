/**
 * Dust motes as shaders. Adapted from Starfall's `MOTE_VERT` and
 * `MOTE_FRAG` (MIT, e01.ai). Each mote's position lives in a unit cube;
 * the vertex shader scales it into its own box, one of three depths, and
 * wraps that box around the camera with `mod`, so the buffer never
 * changes and a frame only moves the camera. Motes fade out at the box's
 * edge, so none pops in or out, and close to the camera.
 *
 * Starfall's motes also drift on a clock. Atlas leaves the drift out, as
 * motion on the map comes only from events: a mote moves on screen only
 * when the camera moves.
 */
export class MoteGlsl {
  /** The vertex shader. `uBox` is the middle depth's box edge in world units; `uHalfHeight` the drawing buffer's half height in pixels. */
  static readonly VERTEX = /* glsl */ `
attribute float aSize;
attribute float aScale;
attribute float aSeed;
uniform float uBox;
uniform float uHalfHeight;
varying float vLight;
void main() {
  float cell = uBox * aScale;
  vec3 rel = mod(position * cell - cameraPosition + cell * 0.5, cell) - cell * 0.5;
  vec4 view = viewMatrix * vec4(cameraPosition + rel, 1.0);
  float dist = max(-view.z, 0.001);
  gl_Position = projectionMatrix * view;
  gl_PointSize = clamp(aSize * aScale * projectionMatrix[1][1] * uHalfHeight / dist, 1.0, 3.0);
  float edge = max(max(abs(rel.x), abs(rel.y)), abs(rel.z)) / (cell * 0.5);
  vLight = (1.0 - smoothstep(0.72, 1.0, edge)) * smoothstep(2.0, 10.0, dist)
         * (0.25 + 1.15 * aSeed * aSeed);
}
`;

  /** The fragment shader: a soft round point in the dust colour. */
  static readonly FRAGMENT = /* glsl */ `
uniform vec3 uColour;
varying float vLight;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = dot(c, c);
  if (r > 1.0 || vLight <= 0.002) discard;
  float i = exp(-r * 3.0) * vLight;
  gl_FragColor = vec4(uColour * i, i);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
}
