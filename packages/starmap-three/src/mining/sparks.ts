// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";

import { Seeded } from "../random";

/** How many motes of light fly at one laser's end: sparks, and chips of ore. */
const COUNT = 56;

/**
 * Moves every mote in the shader, so a working ship costs one draw call.
 * Sparks burst off the rock and die. Chips of ore curl up the beam to the ship.
 */
const VERTEX = /* glsl */ `
attribute vec4 aSeed;
uniform vec3 uHit;
uniform vec3 uNose;
uniform vec3 uLaser;
uniform vec3 uOre;
uniform float uTime;
uniform float uHeight;
varying vec3 vLight;
void main() {
  vec3 out1 = normalize(uNose - uHit);
  vec3 side = normalize(cross(out1, abs(out1.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 over = cross(out1, side);
  float turn = aSeed.z * 6.2832;
  vec3 at;
  float size;
  if (aSeed.w < 0.55) {
    float life = fract(uTime * (0.6 + 0.8 * aSeed.x) + aSeed.y);
    vec3 way = normalize(out1 + (side * cos(turn) + over * sin(turn)) * (0.35 + 1.3 * aSeed.x));
    at = uHit + way * life * (0.45 + 1.1 * aSeed.z);
    size = 0.06 * (1.0 - life);
    vLight = mix(vec3(1.0), mix(uLaser, uOre, step(0.5, aSeed.x)), smoothstep(0.0, 0.35, life)) * (1.0 - life) * 1.3;
  } else {
    float life = fract(uTime * 0.24 + aSeed.y);
    float curl = turn + life * 8.0;
    at = mix(uHit, uNose, life) + (side * cos(curl) + over * sin(curl)) * 0.42 * sin(life * 3.1416) * (0.35 + aSeed.x);
    float fade = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.85, 1.0, life));
    size = (0.035 + 0.04 * aSeed.x) * fade;
    vLight = uOre * fade * (0.8 + 0.5 * sin(uTime * 9.0 + turn));
  }
  vec4 eye = viewMatrix * vec4(at, 1.0);
  gl_Position = projectionMatrix * eye;
  gl_PointSize = max(1.0, size * uHeight * projectionMatrix[1][1] / max(0.1, -eye.z));
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vLight;
void main() {
  float edge = 1.0 - clamp(length(gl_PointCoord - 0.5) * 2.0, 0.0, 1.0);
  gl_FragColor = vec4(vLight, min(1.0, edge * 1.8));
}`;

/** The sparks a laser strikes off a rock, and the ore it draws back to the ship. */
export class Sparks {
  /** The motes for one laser, whose uniforms say where it runs. */
  static make(): Points<BufferGeometry, ShaderMaterial> {
    const random = new Seeded(71);
    const seeds = Float32Array.from({ length: COUNT * 4 }, () => random.next());
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(COUNT * 3), 3),
    );
    geometry.setAttribute("aSeed", new BufferAttribute(seeds, 4));
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uHit: { value: new Vector3() },
        uNose: { value: new Vector3() },
        uLaser: { value: new Color() },
        uOre: { value: new Color() },
        uTime: { value: 0 },
        uHeight: { value: 800 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const size = new Vector2();
    const motes = new Points(geometry, material);
    // The shader places the motes, so the box three.js would test is wrong.
    motes.frustumCulled = false;
    // Points are sized in the canvas's own pixels, of which a sharp screen has more.
    motes.onBeforeRender = (renderer) => {
      material.uniforms.uHeight!.value = renderer.getDrawingBufferSize(size).y;
    };
    return motes;
  }
}
