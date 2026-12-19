// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";

const VERTEX = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vEye;
varying float vAlong;
void main() {
  vec4 at = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vEye = normalize(-at.xyz);
  vAlong = position.y + 0.5;
  gl_Position = projectionMatrix * at;
}`;

/** A white-hot core in a coloured glow, with pulses that run from the ship to the rock. */
const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uColour;
uniform float uTime;
uniform float uPower;
uniform float uLength;
varying vec3 vNormalV;
varying vec3 vEye;
varying float vAlong;
void main() {
  float middle = abs(dot(normalize(vNormalV), normalize(vEye)));
  float run = 0.72 + 0.28 * sin(vAlong * uLength * 5.0 - uTime * 24.0);
  vec3 light = uColour * pow(middle, 2.2) * 0.8 * run + vec3(1.0) * pow(middle, 14.0);
  gl_FragColor = vec4(light * uPower, 1.0);
}`;

const UP = new Vector3(0, 1, 0);

/** The laser as a glowing rod between two points. */
export class BeamMesh {
  /** A rod, to be placed with `place`. */
  static make(): Mesh<CylinderGeometry, ShaderMaterial> {
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uColour: { value: new Color() },
        uTime: { value: 0 },
        uPower: { value: 1 },
        uLength: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    return new Mesh(new CylinderGeometry(1, 1, 1, 14, 1, true), material);
  }

  /** Stretches the rod from one point to another, `width` thick. */
  static place(
    rod: Mesh<CylinderGeometry, ShaderMaterial>,
    from: Vector3,
    to: Vector3,
    width: number,
  ): void {
    const along = new Vector3().subVectors(to, from);
    const length = Math.max(1e-4, along.length());
    rod.position.addVectors(from, to).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(UP, along.divideScalar(length));
    rod.scale.set(width, length, width);
    rod.material.uniforms.uLength!.value = length;
  }
}
