import { FLANK } from "../carrier-flanks";
import { POD } from "../carrier-pods";
import { TOP } from "../carrier-spine";
import { FittingFixtures } from "./fitting-fixtures";
import type { FittingMesh } from "./fitting-mesh";
import { FittingParts } from "./fitting-parts";
import { type Point, Points } from "./points";

const UP: Point = [0, 1, 0];
const FORE: Point = [0, 0, 1];

/** The hull's shoulder, between its flat back and its flank: a point on it and the way it faces. */
const SHOULDER = { at: [47, 27.6] as const, out: Points.unit([0.4, 0.92, 0]) };

/**
 * The Anvil carrier's gear up close: a row of turrets along each
 * shoulder, vents and hatches between them, running lights along each
 * deck edge and each pod's landing strip, window bands on the spine, and
 * masts and dishes on the bridge.
 */
export class CarrierGear {
  /** Adds the gear to `mesh`. */
  static add(mesh: FittingMesh): void {
    const on = (at: Point, out: Point, fine: boolean, draw: () => void) =>
      mesh.at(Points.frame(at, out, FORE), { depth: 2.4, fine }, draw);
    mesh.mirror(() => CarrierGear.side(mesh, on));
    for (const [x, z, height] of [
      [5, -134, 26],
      [-6, -158, 18],
    ] as const)
      on([x, TOP + 20, z], UP, true, () => FittingParts.mast(mesh, height));
    for (const [x, z, r] of [
      [-6, -140, 4.5],
      [6, -152, 3.2],
      [0, 64, 5],
    ] as const)
      on([x, z > 0 ? TOP + 8 : TOP + 20, z], UP, false, () =>
        FittingParts.dish(mesh, r),
      );
    on([0, 0.2, 308.4], UP, true, () => FittingFixtures.lamp(mesh, 1.2));
  }

  /** The starboard side's gear. */
  private static side(
    mesh: FittingMesh,
    on: (at: Point, out: Point, fine: boolean, draw: () => void) => void,
  ): void {
    const { at, out } = SHOULDER;
    for (let k = 0; k < 10; k++) {
      const z = -246 + k * 40;
      on([at[0], at[1], z], out, false, () =>
        FittingParts.turret(mesh, 13, k % 2 ? 2 : 3),
      );
      const between: Point = [at[0], at[1], z + 20];
      if (k % 2)
        on(between, out, false, () => FittingFixtures.vent(mesh, [5, 8], 8));
      else on(between, out, true, () => FittingFixtures.hatch(mesh, [4, 5.5]));
      on([FLANK.x - 3.2, 15.6, z + 10], out, true, () =>
        FittingFixtures.lamp(mesh, 0.9),
      );
      on([FLANK.x - 3.2, 15.6, z + 30], out, true, () =>
        FittingFixtures.lamp(mesh, 0.9),
      );
    }
    for (let k = 0; k < 9; k++) {
      const z = -226 + k * 36;
      on([17.2, 44, z], [1, 0, 0], true, () =>
        FittingFixtures.windows(mesh, [1.5, 9]),
      );
    }
    for (let k = 0; k < 12; k++) {
      const z = POD.z0 + 30 + k * 17;
      on([POD.x + 5, POD.y + POD.h - 0.6, z], UP, true, () =>
        FittingFixtures.lamp(mesh, 0.8),
      );
    }
    on([POD.x, POD.y + POD.h - 0.2, POD.z0 + 16], UP, false, () =>
      FittingParts.turret(mesh, 10),
    );
    on([POD.x + POD.w - 0.4, POD.y, POD.z0 + 120], [1, 0, 0], false, () =>
      FittingFixtures.vent(mesh, [6, 14], 10),
    );
    on([46.4, 8, -304], [1, 0, 0], false, () =>
      FittingFixtures.vent(mesh, [12, 6], 9),
    );
  }
}
