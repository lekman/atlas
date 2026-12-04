import type { Seeded } from "../random";

/** A direction in world space, x, y and z. */
export type Direction = readonly [number, number, number];

/** Where the sky's large shapes sit, so the bake, the runtime sky and the stars agree. */
export interface SkyFrame {
  /** Scrambles the whole nebula. */
  seed: number;
  /** The galactic band's frame: two directions in its plane and its normal. */
  galactic: { x: Direction; normal: Direction; z: Direction };
  /** The gas disc's normal, tilted out of the map's plane. */
  up: Direction;
  /** Toward the warm, dust-brown side of the sky; the far side is teal. */
  warm: Direction;
  /** Two bright lobes the cloud is lit from inside by. */
  cores: readonly [Direction, Direction];
}

const dot = (a: Direction, b: Direction) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Direction, b: Direction): Direction => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Direction): Direction => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const along = (a: Direction, b: Direction, s: number): Direction => [
  a[0] + b[0] * s,
  a[1] + b[1] * s,
  a[2] + b[2] * s,
];

/**
 * The sky's composition, chosen from a seed. Adapted from Starfall's
 * "field frame" (MIT, e01.ai): a gas disc a little below the horizon with
 * a dust lane through it, tilted so the lane crosses the frame at a slant
 * and changes height with heading, a warm side and a cool side, and a
 * galactic band on a plane well away from the disc. The Star Map's camera
 * looks down on the systems from 20 to 50 degrees above them, so the disc
 * sits inside the frame from every heading.
 */
export class SkyFrames {
  /** The frame for a seeded random source. */
  static make(random: Seeded): SkyFrame {
    const seed = random.between(0, 64);
    const sign = () => (random.next() < 0.5 ? -1 : 1);
    const normal = unit([sign(), 0.55 + random.next() * 0.35, sign()]);
    const x = unit(cross([0, 1, 0], normal));
    const z = unit(cross(normal, x));
    const heading = random.between(0, Math.PI * 2);
    const warmFlat: Direction = [Math.cos(heading), 0, Math.sin(heading)];
    const tilt = 0.28 + (random.next() - 0.5) * 0.1;
    const up = unit(along([0, Math.cos(tilt), 0], warmFlat, -Math.sin(tilt)));
    const warm = unit(along(warmFlat, up, -dot(warmFlat, up)));
    const first = random.direction();
    let second = random.direction();
    for (let i = 0; i < 24 && dot(first, second) > 0.4; i++)
      second = random.direction();
    return {
      seed,
      galactic: { x, normal, z },
      up,
      warm,
      cores: [first, second],
    };
  }

  /** The dot product of two directions, for the specs and the star catalogue. */
  static dot(a: Direction, b: Direction): number {
    return dot(a, b);
  }
}
