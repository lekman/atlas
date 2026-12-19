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

import { Seeded } from "../random";
import { MoteGlsl } from "./mote-glsl";
import { NebulaPalette } from "./nebula-palette";

/**
 * Each mote's box as a share of `BOX`: near, middle and far. The cycle
 * repeats every five motes, so any prefix of the buffer keeps the same mix.
 */
const DEPTHS = [0.35, 0.35, 1, 1, 3];

/** The middle depth's box edge, in world units: a ship close-up sits about 12 to 17 units from the camera. */
const BOX = 80;

/**
 * Dust motes: faint points in boxes that wrap around the camera, which
 * give a sense of depth as the camera moves. Adapted from Starfall's dust
 * field (MIT, e01.ai). They move only when the camera moves, add no
 * motion of their own, and hide under reduced motion.
 */
export class Motes {
  /** The points, drawn with the scene. */
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private count = 0;

  /** `most` motes, the most any tier draws. */
  constructor(most: number) {
    const random = new Seeded(7);
    const positions = new Float32Array(most * 3);
    const sizes = new Float32Array(most);
    const scales = new Float32Array(most);
    const seeds = new Float32Array(most);
    for (let i = 0; i < most; i++) {
      positions.set([random.next(), random.next(), random.next()], i * 3);
      sizes[i] = 0.06 + random.next() ** 2.4 * 0.18;
      scales[i] = DEPTHS[i % DEPTHS.length]!;
      seeds[i] = random.next();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));
    geometry.setAttribute("aScale", new BufferAttribute(scales, 1));
    geometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
    geometry.boundingSphere = new Sphere(new Vector3(), 1);
    const dust = NebulaPalette.unit("brown").map((c) => c * 0.08);
    const material = new ShaderMaterial({
      uniforms: {
        uBox: { value: BOX },
        uHalfHeight: { value: 300 },
        uColour: { value: new Vector3(...dust) },
      },
      vertexShader: MoteGlsl.VERTEX,
      fragmentShader: MoteGlsl.FRAGMENT,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
  }

  /** Draws only the first `count` motes; 0 hides them. */
  setCount(count: number): void {
    this.count = count;
    this.points.geometry.setDrawRange(0, count);
  }

  /** Sets the drawing buffer's half height in pixels, and hides the motes under reduced motion. */
  update(halfHeight: number, reducedMotion: boolean): void {
    this.points.material.uniforms.uHalfHeight!.value = halfHeight;
    this.points.visible = this.count > 0 && !reducedMotion;
  }
}
