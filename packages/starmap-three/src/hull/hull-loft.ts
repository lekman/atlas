import { BufferGeometry, Float32BufferAttribute } from "three";

/** A cross section of a lofted hull: where it sits along the hull, its half width and height, and how far it sits up. */
export interface Station {
  z: number;
  w: number;
  h: number;
  y?: number;
}

/** A unit half section, the right side from bottom to top. */
export type Profile = readonly (readonly [number, number])[];

/** A chamfered box. */
export const BOX_PROFILE: Profile = [
  [0.7, -1],
  [1, -0.7],
  [1, 0.7],
  [0.7, 1],
];

/**
 * A hull lofted through cross sections, as Starfall's ship library lofts
 * its hulls (MIT, e01.ai): a half section is mirrored into a closed ring,
 * the ring is stretched to each station's width and height, neighbouring
 * rings are joined, and both ends are capped. Faces are flat, so the hull
 * reads as plated, not moulded.
 */
export class HullLoft {
  /** The loft through `stations`, its middle `x` metres to the right. */
  static geometry(
    stations: readonly Station[],
    profile: Profile = BOX_PROFILE,
    x = 0,
  ): BufferGeometry {
    const ring = [
      ...profile,
      ...[...profile].reverse().map(([px, py]) => [-px, py] as const),
    ];
    const at = (s: Station, i: number) => {
      const [px, py] = ring[i % ring.length]!;
      return [x + px * s.w, (s.y ?? 0) + py * s.h, s.z];
    };
    const points: number[] = [];
    for (let k = 0; k + 1 < stations.length; k++)
      for (let i = 0; i < ring.length; i++) {
        const [a, b] = [stations[k]!, stations[k + 1]!];
        points.push(...at(a, i), ...at(a, i + 1), ...at(b, i + 1));
        points.push(...at(a, i), ...at(b, i + 1), ...at(b, i));
      }
    for (const [s, flip] of [
      [stations[0]!, true],
      [stations.at(-1)!, false],
    ] as const)
      for (let i = 1; i + 1 < ring.length; i++) {
        const tri = [at(s, 0), at(s, i), at(s, i + 1)];
        points.push(...(flip ? [tri[0]!, tri[2]!, tri[1]!] : tri).flat());
      }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
}
