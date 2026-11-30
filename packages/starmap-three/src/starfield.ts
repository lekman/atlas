import { BufferAttribute, BufferGeometry, Points, PointsMaterial } from "three";

import { Seeded } from "./random";

/**
 * The distant stars, as the first sketch drew them: 4,000 points on a far
 * shell, each faintly warm or cool, all kept under the bloom threshold.
 */
export class Starfield {
  /** A shell of `count` points at `radius`. */
  static build(count: number, radius: number): Points {
    const random = new Seeded(42);
    const positions = new Float32Array(count * 3);
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const z = random.between(-1, 1);
      const angle = random.between(0, Math.PI * 2);
      const ring = Math.sqrt(1 - z * z) * radius;
      positions.set(
        [Math.cos(angle) * ring, z * radius, Math.sin(angle) * ring],
        i * 3,
      );
      const bright = 0.18 + random.next() * 0.4;
      const warm = random.next();
      colours.set(
        [bright * (0.8 + 0.2 * warm), bright * 0.88, bright * (1 - 0.2 * warm)],
        i * 3,
      );
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("color", new BufferAttribute(colours, 3));
    const points = new Points(
      geometry,
      new PointsMaterial({
        size: 1.6,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    points.frustumCulled = false;
    return points;
  }
}
