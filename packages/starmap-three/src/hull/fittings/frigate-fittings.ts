import { EngineBell } from "./engine-bell";
import type { FittingMesh } from "./fitting-mesh";
import { FrigateArmour } from "./frigate-armour";
import { FrigateGear } from "./frigate-gear";
import { type Point, Points } from "./points";

/** The frigate's three drives: where each bell joins its housing, its radius and its length. */
const DRIVES: readonly (readonly [Point, number, number])[] = [
  [[7.5, 1, -50.72], 3.5, 3.1],
  [[-7.5, 1, -50.72], 3.5, 3.1],
  [[0, 6.5, -48.42], 2.7, 2.8],
];

/**
 * Everything the Ion frigate shows only close up: its armour, its gear,
 * and a bell with inner structure on each of its three drives. Nothing
 * reaches past the hull's nose or tail, so its length on the map holds.
 */
export class FrigateFittings {
  /** Adds the frigate's fittings to `mesh`. */
  static add(mesh: FittingMesh): void {
    FrigateArmour.add(mesh);
    FrigateGear.add(mesh);
    for (const [at, radius, length] of DRIVES)
      mesh.at(
        Points.frame(at, [0, 1, 0], [0, 0, -1]),
        { depth: 0.4, lengthwise: true },
        () => EngineBell.add(mesh, radius, length),
      );
  }
}
