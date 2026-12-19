// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { type BufferGeometry, IcosahedronGeometry, Vector3 } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { Noise } from "../planets/noise";
import { Seeded } from "../random";

/** How many flat faces a rock is cut with, and how many craters it has. */
const CUTS = 9;
const CRATERS = 7;

/** The smaller of two numbers, rounded where they meet over a width of `k`. */
const softMin = (a: number, b: number, k: number) => {
  const h = Math.max(0, 1 - Math.abs(a - b) / k);
  return Math.min(a, b) - h * h * k * 0.25;
};

/** A crater's depth profile: a bowl inside its edge at 1, and a low rim around it. */
const bowl = (x: number) =>
  (x < 1 ? x * x - 1 : 0) + 0.35 * Math.exp(-(((x - 1) / 0.16) ** 2));

/**
 * The shape of an asteroid: lumps from fractal noise, cut by a few flat
 * faces as though struck, and pitted with craters. The same seed always
 * makes the same rock.
 */
export class RockShape {
  /** How far the surface is from the rock's middle in each direction, around 1. */
  static radius(seed: number): (direction: Vector3) => number {
    const random = new Seeded(Math.round(seed * 7919) + 17);
    const noise = Noise.field(Math.round(seed * 1009) + 5);
    const directions = (count: number) =>
      Array.from({ length: count }, () => new Vector3(...random.direction()));
    const cuts = directions(CUTS).map((facing) => ({
      facing,
      at: random.between(0.74, 0.98),
    }));
    const craters = directions(CRATERS).map((middle) => ({
      middle,
      width: random.between(0.16, 0.46),
      depth: random.between(0.04, 0.11),
    }));
    return (d) => {
      let radius = 0.8 + 0.5 * noise(d.x * 1.3 + 9, d.y * 1.3, d.z * 1.3, 4);
      for (const { facing, at } of cuts) {
        const toward = d.dot(facing);
        if (toward > 0.2) radius = softMin(radius, at / toward, 0.05);
      }
      for (const { middle, width, depth } of craters)
        radius += depth * bowl(Math.acos(Math.min(1, d.dot(middle))) / width);
      return radius + 0.09 * (noise(d.x * 6, d.y * 6, d.z * 6, 3) - 0.5);
    };
  }

  /** The rock as a smooth mesh: `detail` is how finely its faces are split. */
  static geometry(seed: number, detail: number): BufferGeometry {
    const ball = new IcosahedronGeometry(1, detail);
    ball.deleteAttribute("uv");
    ball.deleteAttribute("normal");
    const shape = mergeVertices(ball);
    ball.dispose();
    const radius = RockShape.radius(seed);
    const position = shape.attributes.position!;
    const v = new Vector3();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).normalize();
      v.multiplyScalar(radius(v));
      position.setXYZ(i, v.x, v.y, v.z);
    }
    shape.computeVertexNormals();
    return shape;
  }
}
