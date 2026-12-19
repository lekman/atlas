// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Points,
  ShaderMaterial,
  Sphere,
  Vector3,
} from "three";

import type { SkyFrame } from "./sky-frame";
import { StarCatalogue } from "./star-catalogue";
import { Seeded } from "../random";

const VERTEX = /* glsl */ `
attribute vec3 aColour;
attribute float aSize;
uniform float uPixelRatio;
varying vec3 vColour;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(aSize, 1.2) * uPixelRatio;
  vColour = aColour;
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vColour;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = dot(c, c);
  if (r > 1.0) discard;
  float i = exp(-r * 3.0);
  gl_FragColor = vec4(vColour * i, i);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * The distant stars in one draw. Adapted from Starfall's star field (MIT,
 * e01.ai): blackbody colours, a steep spread of brightness, a band along
 * the galactic plane, and a point size from brightness alone, since stars
 * are too far away to grow as the camera nears them. The stars sit on a
 * unit sphere that the backdrop's rig keeps on the camera.
 */
export class Starfield {
  /** The points, drawn just after the sky. */
  readonly points: Points<BufferGeometry, ShaderMaterial>;

  /** `count` stars, the most any tier draws, for a sky frame. */
  constructor(frame: SkyFrame, count: number) {
    const stars = StarCatalogue.build(count, frame, new Seeded(42));
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(stars.positions, 3));
    geometry.setAttribute("aColour", new BufferAttribute(stars.colours, 3));
    geometry.setAttribute("aSize", new BufferAttribute(stars.sizes, 1));
    geometry.boundingSphere = new Sphere(new Vector3(), 1.1);
    const material = new ShaderMaterial({
      uniforms: { uPixelRatio: { value: 1 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = -9_999;
  }

  /** Draws only the first `count` stars, a fair sample of the whole catalogue. */
  setCount(count: number): void {
    this.points.geometry.setDrawRange(0, count);
  }

  /** Keeps each star's size in screen pixels at the canvas's pixel ratio. */
  setPixelRatio(ratio: number): void {
    this.points.material.uniforms.uPixelRatio!.value = ratio;
  }
}
