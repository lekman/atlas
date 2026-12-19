// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";

/** How many trains of packets run along a beam, and how many packets ride in each. */
const TRAINS = 4;
const RIDERS = 4;

/**
 * Moves the packets in the shader: trains of bright points that run from
 * sender to receiver, pulsing as they go, and fading in and out at the
 * ships so they seem to leave one and reach the other.
 */
const VERTEX = /* glsl */ `
attribute vec2 aSeed;
uniform vec3 uFrom;
uniform vec3 uTo;
uniform float uTime;
uniform float uPhase;
uniform float uRatio;
varying float vLight;
void main() {
  float t = fract(aSeed.x + uPhase);
  vec4 eye = viewMatrix * vec4(mix(uFrom, uTo, t), 1.0);
  gl_Position = projectionMatrix * eye;
  float ends = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.94, 1.0, t));
  vLight = ends * (0.55 + 0.45 * sin(uTime * 5.0 + aSeed.y * 6.2832));
  gl_PointSize = (3.0 + 2.5 * aSeed.y) * uRatio;
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uColour;
uniform float uStream;
varying float vLight;
void main() {
  float edge = 1.0 - clamp(length(gl_PointCoord - 0.5) * 2.0, 0.0, 1.0);
  vec3 light = mix(uColour, vec3(1.0), edge * edge) * vLight * uStream;
  gl_FragColor = vec4(light, edge);
}`;

/** The packets that stream along a tight beam. */
export class Packets {
  /** The packets for one beam, whose uniforms say where it runs. */
  static make(): Points<BufferGeometry, ShaderMaterial> {
    const seeds: number[] = [];
    for (let train = 0; train < TRAINS; train++)
      for (let rider = 0; rider < RIDERS; rider++)
        seeds.push(train / TRAINS + rider * 0.014, (rider + 1) / RIDERS);
    const geometry = new BufferGeometry();
    const count = TRAINS * RIDERS;
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(count * 3), 3),
    );
    geometry.setAttribute(
      "aSeed",
      new BufferAttribute(Float32Array.from(seeds), 2),
    );
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uFrom: { value: new Vector3() },
        uTo: { value: new Vector3() },
        uTime: { value: 0 },
        uPhase: { value: 0 },
        uRatio: { value: 1 },
        uColour: { value: new Color() },
        uStream: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const packets = new Points(geometry, material);
    packets.frustumCulled = false;
    // Points are sized in the canvas's own pixels, of which a sharp screen has more.
    packets.onBeforeRender = (renderer) => {
      material.uniforms.uRatio!.value = renderer.getPixelRatio();
    };
    return packets;
  }

  /**
   * How far along its beam a packet moves each second, as a share of the
   * beam: about 120 units a second, so a short beam is crossed in a few
   * seconds and a long one between systems takes longer, but not minutes.
   */
  static speed(length: number): number {
    return Math.min(0.3, Math.max(0.025, 120 / Math.max(1, length)));
  }
}
