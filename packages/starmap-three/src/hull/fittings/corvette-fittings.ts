import { CorvetteHull } from "../corvette-hull";
import { EngineBell } from "./engine-bell";
import { FittingFixtures } from "./fitting-fixtures";
import type { FittingMesh } from "./fitting-mesh";
import { FittingParts } from "./fitting-parts";
import type { Plating } from "./fitting-plates";
import { FittingSkins } from "./fitting-skins";
import { type Point, Points } from "./points";

/** The corvette's plating: plates under two metres across, since the hull is only 44 metres long. */
const PLATES: Plating = {
  cell: 1.9,
  lift: 0.17,
  gap: 0.16,
  bevel: 0.05,
  seed: 44,
  scorch: [-17.5, -9],
  bare: 0.03,
};

const UP: Point = [0, 1, 0];
const FORE: Point = [0, 0, 1];

/**
 * Everything the Hammer corvette shows only close up: plates over its
 * slab, its prow, its command block, its sponsons and its nacelles; a
 * turret on each sponson behind the twin barrels; vents, hatches, a mast,
 * running lights at the sponson tips; and a bell with inner structure on
 * each nacelle's drive. Nothing reaches past the hull's nose or tail.
 */
export class CorvetteFittings {
  /** Adds the corvette's fittings to `mesh`. */
  static add(mesh: FittingMesh): void {
    const { SLAB, PROW, NACELLE } = CorvetteHull;
    FittingSkins.loft(mesh, SLAB, CorvetteHull.SECTION, PLATES);
    FittingSkins.loft(mesh, PROW, CorvetteHull.SECTION, {
      ...PLATES,
      cell: 1.5,
      seed: 45,
    });
    FittingSkins.box(
      mesh,
      [0, 2.85, 5.6],
      [2.1, 0.85, 4.2],
      ["x+", "x-", "y+", "z-"],
      { ...PLATES, cell: 1.4, seed: 46 },
    );
    FittingSkins.box(
      mesh,
      [0, 0.2, -18],
      [1.15, 1.15, 3],
      ["x+", "x-", "y+", "y-"],
      { ...PLATES, cell: 1.3, seed: 47 },
    );
    mesh.mirror(() => CorvetteFittings.side(mesh, NACELLE));
    const on = (at: Point, fine: boolean, draw: () => void) =>
      mesh.at(Points.frame(at, UP, FORE), { depth: 0.5, fine }, draw);
    on([0, 3.9, 6.2], true, () => FittingParts.mast(mesh, 3.4));
    on([0.9, 3.7, 3], true, () => FittingParts.dish(mesh, 0.7));
    on([0, 3.72, 1.2], true, () => FittingFixtures.hatch(mesh, [0.7, 0.9]));
    on([0, 2.72, -4.5], false, () => FittingFixtures.vent(mesh, [1.2, 1.7], 6));
    on([0, 1.4, 21.2], true, () => FittingFixtures.lamp(mesh, 0.16));
    on([0, 1.52, -20.4], true, () => FittingFixtures.lamp(mesh, 0.16));
  }

  /** The starboard side: sponson, nacelle, turret, vent, lights and the drive's bell. */
  private static side(
    mesh: FittingMesh,
    nacelle: (typeof CorvetteHull)["NACELLE"],
  ): void {
    const small = { ...PLATES, cell: 1.5 };
    FittingSkins.box(
      mesh,
      [4.9, 2.2, 8.6],
      [2, 1.05, 3.8],
      ["x+", "y+", "z+", "z-"],
      { ...small, seed: 48 },
    );
    FittingSkins.box(
      mesh,
      [5.3, 0.4, 8.2],
      [1.5, 0.95, 2.8],
      ["x+", "y-", "z+", "z-"],
      { ...small, seed: 49 },
    );
    FittingSkins.loft(
      mesh,
      nacelle,
      CorvetteHull.SECTION,
      { ...small, seed: 50 },
      5,
    );
    const on = (at: Point, out: Point, fine: boolean, draw: () => void) =>
      mesh.at(Points.frame(at, out, FORE), { depth: 0.5, fine }, draw);
    on([5.6, 3.42, 6.4], UP, false, () => FittingParts.turret(mesh, 1.9));
    on([5, 2.63, -10], UP, false, () =>
      FittingFixtures.vent(mesh, [0.9, 1.6], 6),
    );
    on([7.07, 2.2, 8.6], [1, 0, 0], true, () =>
      FittingFixtures.hatch(mesh, [0.6, 1.1]),
    );
    on([6.9, 3.42, 11.8], UP, true, () => FittingFixtures.lamp(mesh, 0.18));
    on([6.9, 3.42, 5.2], UP, true, () => FittingFixtures.lamp(mesh, 0.18));
    mesh.rise([1, 0, 0], 3, true);
    FittingFixtures.pipe(
      mesh,
      [
        [3.95, 1.4, -6],
        [3.95, 1.4, -1],
        [4.05, 2.4, 3.5],
        [3.2, 2.4, 4.6],
      ],
      0.14,
    );
    mesh.at(
      Points.frame([5, 0.4, -19.72], UP, [0, 0, -1]),
      { depth: 0.3, lengthwise: true },
      () => EngineBell.add(mesh, 1.9, 2.1),
    );
  }
}
