import { FittingBox } from "./fitting-box";
import type { FittingMesh } from "./fitting-mesh";
import { FittingShapes } from "./fitting-shapes";
import type { Point } from "./points";

/**
 * The small fixtures a hull carries, each built in the mesh's current
 * frame, standing on the plane y = 0: vents, hatches, pipe runs, running
 * lights and window bands.
 */
export class FittingFixtures {
  /** A vent `half` metres to each side: a low frame round a dark well crossed by `slats` slanted slats. */
  static vent(
    mesh: FittingMesh,
    half: readonly [number, number],
    slats: number,
  ): void {
    const [hx, hz] = half;
    const rim = Math.min(hx, hz) * 0.16;
    const lift = rim * 1.6;
    mesh.paint("gunmetal", 0.85);
    for (const side of [-1, 1]) {
      FittingShapes.block(
        mesh,
        [side * (hx - rim / 2), 0],
        [rim / 2, hz],
        [0, lift],
        rim * 0.3,
      );
      FittingShapes.block(
        mesh,
        [0, side * (hz - rim / 2)],
        [hx - rim, rim / 2],
        [0, lift],
        rim * 0.3,
      );
    }
    mesh
      .paint("soot", 0.35)
      .quad([-hx, 0.02, -hz], [-hx, 0.02, hz], [hx, 0.02, hz], [hx, 0.02, -hz]);
    mesh.paint("metal", 0.7);
    for (let k = 0; k < slats; k++) {
      const z = -hz + rim + ((k + 0.5) / slats) * (hz - rim) * 2;
      const deep = ((hz - rim) / slats) * 0.42;
      mesh.quad(
        [-hx + rim, lift * 0.25, z - deep],
        [-hx + rim, lift * 0.9, z + deep],
        [hx - rim, lift * 0.9, z + deep],
        [hx - rim, lift * 0.25, z - deep],
      );
    }
  }

  /** A hatch `half` metres to each side: a raised rim, a door inside it and a light. */
  static hatch(mesh: FittingMesh, half: readonly [number, number]): void {
    const [hx, hz] = half;
    const rim = Math.min(hx, hz) * 0.14;
    FittingShapes.block(
      mesh.paint("gunmetal", 0.85),
      [0, 0],
      [hx, hz],
      [0, rim],
      rim * 0.35,
    );
    FittingShapes.block(
      mesh.paint("armour", 0.95),
      [0, 0],
      [hx - rim * 1.6, hz - rim * 1.6],
      [rim, rim * 1.7],
      rim * 0.3,
    );
    FittingBox.add(
      mesh.paint("lamp", 1),
      [hx - rim * 0.8, rim * 1.2, hz - rim * 0.8],
      [rim * 0.3, rim * 0.3, rim * 0.3],
    );
  }

  /** A pipe of radius `r` through `points`, standing on the skin, with a collar at each joint. */
  static pipe(mesh: FittingMesh, points: readonly Point[], r: number): void {
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i] as Point, points[i + 1] as Point];
      FittingShapes.tube(mesh.paint("metal", 0.8), a, b, [r, r], 8);
      FittingShapes.tube(
        mesh.paint("gunmetal", 0.75),
        a,
        [
          a[0] + (b[0] - a[0]) * 0.06,
          a[1] + (b[1] - a[1]) * 0.06,
          a[2] + (b[2] - a[2]) * 0.06,
        ],
        [r * 1.45, r * 1.45],
        8,
        { caps: "both" },
      );
    }
  }

  /** A running light `size` metres across, on a small foot. */
  static lamp(mesh: FittingMesh, size: number): void {
    FittingShapes.block(
      mesh.paint("gunmetal", 0.8),
      [0, 0],
      [size * 0.8, size * 0.8],
      [0, size * 0.5],
      size * 0.15,
    );
    FittingBox.add(
      mesh.paint("lamp", 1),
      [0, size * 0.85, 0],
      [size * 0.45, size * 0.35, size * 0.45],
    );
  }

  /** A band of lit windows `half` metres to each side, sunk in a dark frame. */
  static windows(mesh: FittingMesh, half: readonly [number, number]): void {
    const [hx, hz] = half;
    const rim = Math.min(hx, hz) * 0.3;
    FittingShapes.block(
      mesh.paint("gunmetal", 0.8),
      [0, 0],
      [hx + rim, hz + rim],
      [0, rim * 0.9],
      rim * 0.4,
    );
    mesh
      .paint("window", 1)
      .quad(
        [-hx, rim * 0.93, -hz],
        [-hx, rim * 0.93, hz],
        [hx, rim * 0.93, hz],
        [hx, rim * 0.93, -hz],
      );
  }
}
