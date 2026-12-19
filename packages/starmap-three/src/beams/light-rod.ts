// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";

/**
 * Places the tube between the two ends in the shader, and widens it with
 * its distance from the camera, so a beam between two far systems stays a
 * few pixels wide and one between two near ships does not swell.
 */
const VERTEX = /* glsl */ `
uniform vec3 uFrom;
uniform vec3 uTo;
uniform float uWidth;
uniform float uSpread;
varying float vFacing;
varying float vAlong;
void main() {
  vec3 way = normalize(uTo - uFrom);
  vec3 side = normalize(cross(way, abs(way.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 over = cross(way, side);
  vec3 axis = mix(uFrom, uTo, position.y + 0.5);
  vec3 out1 = side * position.x + over * position.z;
  float depth = max(0.1, -(viewMatrix * vec4(axis, 1.0)).z);
  vec3 at = axis + out1 * max(uWidth, depth * uSpread);
  vec3 eye = normalize(cameraPosition - at);
  vFacing = abs(dot(normalize(out1), eye));
  vAlong = position.y + 0.5;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;

/** A white core in a coloured glow, with a faint shimmer that runs from sender to receiver. */
const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uColour;
uniform float uOpacity;
uniform float uTime;
uniform float uLength;
varying float vFacing;
varying float vAlong;
void main() {
  float run = 0.82 + 0.18 * sin(vAlong * uLength * 0.6 - uTime * 7.0);
  vec3 light = uColour * pow(vFacing, 1.6) * run + vec3(1.0) * pow(vFacing, 10.0) * 0.8;
  gl_FragColor = vec4(light * uOpacity, 1.0);
}`;

/** A tight beam's light: a glowing tube from one point to another. */
export class LightRod {
  /** A tube, to be placed with `place`. */
  static make(): Mesh<CylinderGeometry, ShaderMaterial> {
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uFrom: { value: new Vector3() },
        uTo: { value: new Vector3() },
        uWidth: { value: 0.06 },
        uSpread: { value: 0.003 },
        uColour: { value: new Color() },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
        uLength: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const rod = new Mesh(new CylinderGeometry(1, 1, 1, 10, 48, true), material);
    // The shader places the tube, so the box three.js would test is wrong.
    rod.frustumCulled = false;
    return rod;
  }

  /** Runs the tube from `from` to `to`; `spread` is how wide one unit of distance from the camera makes it. */
  static place(
    rod: Mesh<CylinderGeometry, ShaderMaterial>,
    from: Vector3,
    to: Vector3,
    spread: number,
  ): void {
    const { uniforms } = rod.material;
    uniforms.uFrom!.value.copy(from);
    uniforms.uTo!.value.copy(to);
    uniforms.uSpread!.value = spread;
    uniforms.uLength!.value = from.distanceTo(to);
  }
}
