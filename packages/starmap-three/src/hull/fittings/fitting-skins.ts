import { Seeded } from "../../random";
import type { Profile, Station } from "../hull-loft";
import type { FittingMesh } from "./fitting-mesh";
import { FittingPlates, type Plating } from "./fitting-plates";
import type { Point } from "./points";

/** The faces of a box, as the axis each looks along and which way. */
export type BoxFace = "x+" | "x-" | "y+" | "y-" | "z+" | "z-";

/**
 * Lays armour plates over the hull's own parts, as `HullKit` builds them:
 * a lofted hull, a tube along the hull, or chosen faces of a box. Each
 * takes the same numbers the part was built from, so the plates lie on
 * its skin.
 */
export class FittingSkins {
  /** Plates over a hull lofted through `stations` with the shape of `profile`, its middle `x` metres to starboard. */
  static loft(
    mesh: FittingMesh,
    stations: readonly Station[],
    profile: Profile,
    plating: Plating,
    x = 0,
  ): void {
    const random = new Seeded(plating.seed);
    const ring = [
      ...profile,
      ...[...profile].reverse().map(([px, py]) => [-px, py] as const),
    ];
    const at = (s: Station, i: number): Point => {
      const [px, py] = ring[i % ring.length] as readonly [number, number];
      return [x + px * s.w, (s.y ?? 0) + py * s.h, s.z];
    };
    for (let k = 0; k + 1 < stations.length; k++)
      for (let i = 0; i < ring.length; i++) {
        const [s0, s1] = [stations[k] as Station, stations[k + 1] as Station];
        FittingPlates.face(
          mesh,
          [at(s0, i), at(s0, i + 1), at(s1, i + 1), at(s1, i)],
          plating,
          random,
        );
      }
  }

  /** Plates round a tube along z at x, y, from `z[0]` to `z[1]`, its radius going from `r[0]` to `r[1]`, in `sides` flat strips. */
  static tube(
    mesh: FittingMesh,
    at: readonly [number, number],
    z: readonly [number, number],
    r: readonly [number, number],
    sides: number,
    plating: Plating,
  ): void {
    const random = new Seeded(plating.seed);
    const point = (i: number, end: 0 | 1): Point => {
      const t = (i / sides) * Math.PI * 2;
      const radius = (r[end] as number) * 1.03;
      return [
        at[0] + Math.sin(t) * radius,
        at[1] + Math.cos(t) * radius,
        z[end] as number,
      ];
    };
    for (let i = 0; i < sides; i++)
      FittingPlates.face(
        mesh,
        [point(i + 1, 0), point(i, 0), point(i, 1), point(i + 1, 1)],
        plating,
        random,
      );
  }

  /** Plates over the named faces of a box centred at `at` with half sizes `half`. */
  static box(
    mesh: FittingMesh,
    at: Point,
    half: Point,
    faces: readonly BoxFace[],
    plating: Plating,
  ): void {
    const random = new Seeded(plating.seed);
    for (const face of faces) {
      const axis = "xyz".indexOf(face[0] as string);
      const side = face[1] === "+" ? 1 : -1;
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const corner = (su: number, sv: number): Point => {
        const p = [0, 0, 0];
        p[axis] = (at[axis] as number) + side * (half[axis] as number);
        p[u] = (at[u] as number) + su * (half[u] as number);
        p[v] = (at[v] as number) + sv * (half[v] as number);
        return p as unknown as Point;
      };
      const ring: [Point, Point, Point, Point] =
        side > 0
          ? [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
          : [corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1)];
      FittingPlates.face(mesh, ring, plating, random);
    }
  }
}
