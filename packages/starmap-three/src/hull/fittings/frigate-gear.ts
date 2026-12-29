import { FittingFixtures } from "./fitting-fixtures";
import type { FittingMesh } from "./fitting-mesh";
import { FittingParts } from "./fitting-parts";
import { type Point, Points } from "./points";

const UP: Point = [0, 1, 0];
const DOWN: Point = [0, -1, 0];
const FORE: Point = [0, 0, 1];

/**
 * The Ion frigate's gear up close: turrets on the engine blocks, the
 * sponson and the belly; vents over the engines; masts and a dish on the
 * bridge and the pylon; pipes along the notch in each flank; hatches,
 * window bands and running lights.
 */
export class FrigateGear {
  /** Adds the gear to `mesh`. */
  static add(mesh: FittingMesh): void {
    const on = (
      at: Point,
      out: Point,
      depth: number,
      fine: boolean,
      draw: () => void,
    ) => mesh.at(Points.frame(at, out, FORE), { depth, fine }, draw);
    mesh.mirror(() => {
      on([7.5, 5.76, -40], UP, 1.2, false, () =>
        FittingParts.turret(mesh, 4.4),
      );
      on([7.5, 5.76, -18.5], UP, 1.2, false, () =>
        FittingParts.turret(mesh, 3.6),
      );
      on([7.5, 5.7, -29.5], UP, 0.6, false, () =>
        FittingFixtures.vent(mesh, [2.6, 3.4], 7),
      );
      on([12.44, 1, -24], [1, 0, 0], 0.6, false, () =>
        FittingFixtures.vent(mesh, [2.2, 4.6], 9),
      );
      on([12.44, 1, -40], [1, 0, 0], 0.6, true, () =>
        FittingFixtures.hatch(mesh, [1.6, 2.2]),
      );
      FrigateGear.pipes(mesh);
    });
    on([-14.5, 2.34, -6], UP, 1, false, () => FittingParts.turret(mesh, 3.4));
    on([0, -8.62, -30], DOWN, 0.4, false, () => FittingParts.turret(mesh, 4));
    on([0, 10.4, -41], UP, 1, true, () => FittingParts.mast(mesh, 9));
    on([0, 10.4, -29], UP, 1, false, () => FittingParts.dish(mesh, 2.2));
    on([5, 11.06, 3.5], UP, 0.8, true, () => FittingParts.mast(mesh, 6));
    on([3.4, 11.06, 9], UP, 0.8, true, () => FittingParts.dish(mesh, 1.2));
    on([7.46, 8.5, 6], [1, 0, 0], 0.4, true, () =>
      FittingFixtures.windows(mesh, [0.55, 4.6]),
    );
    on([0.94, 8.5, 6], [-1, 0, 0], 0.4, true, () =>
      FittingFixtures.windows(mesh, [0.55, 4.6]),
    );
    for (const at of [
      [-14.5, 2.3, 6.2],
      [-14.5, 2.3, -14.2],
      [0, 10.4, -23],
      [0, -2.4, 53.2],
    ] as const)
      on(at, UP, 0.5, true, () => FittingFixtures.lamp(mesh, 0.42));
  }

  /** Two pipes along the notch in the starboard flank, joined to the hull by short stubs. */
  private static pipes(mesh: FittingMesh): void {
    mesh.rise([1, 0, 0], 5, true);
    const run = (y: number, r: number): Point[] =>
      [-46, -30, -12, 4, 14, 24].map((z) => {
        const t = (z + 54) / 108;
        const w =
          t < 0.3
            ? 12.2
            : t < 0.52
              ? 12.4 - (t - 0.3) * 6.4
              : 11 - (t - 0.52) * 18.6;
        return [w * 0.74 + r, y - t * 1.2, z];
      });
    FittingFixtures.pipe(mesh, run(2.2, 0.42), 0.42);
    FittingFixtures.pipe(mesh, run(3.1, 0.26), 0.26);
  }
}
