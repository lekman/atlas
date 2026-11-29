import {
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
} from "three";

import { Seeded } from "./random";

/** The distant stars: points on a far shell, dim enough to stay under the bloom threshold. */
export class Starfield {
  /** A shell of `count` points at `radius`. */
  static build(count: number, radius: number): Points {
    const random = new Seeded(42);
    const positions: number[] = [];
    for (let i = 0; i < count; i++) {
      const z = random.between(-1, 1);
      const angle = random.between(0, Math.PI * 2);
      const r = Math.sqrt(1 - z * z) * radius;
      positions.push(Math.cos(angle) * r, z * radius, Math.sin(angle) * r);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    return new Points(
      geometry,
      new PointsMaterial({
        color: 0x9aa4b8,
        size: 1.4,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.55,
      }),
    );
  }
}
