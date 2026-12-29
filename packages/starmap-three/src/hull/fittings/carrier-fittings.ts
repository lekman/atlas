import { AFT, DRIVES, THROAT } from "../carrier-hull";
import { POD } from "../carrier-pods";
import { CarrierArmour } from "./carrier-armour";
import { CarrierGear } from "./carrier-gear";
import { EngineBell } from "./engine-bell";
import type { FittingMesh } from "./fitting-mesh";
import { FittingSkins } from "./fitting-skins";
import { type Point, Points } from "./points";

/**
 * Everything the Anvil carrier shows only close up: its armour, its gear,
 * and a bell with inner structure on each flight pod's drive and on each of
 * the five main drives, which sit between the stern shrouds. Nothing
 * reaches past the hull's nose or tail.
 */
export class CarrierFittings {
  /** Adds the carrier's fittings to `mesh`. */
  static add(mesh: FittingMesh): void {
    CarrierArmour.add(mesh);
    CarrierGear.add(mesh);
    for (const [x, y, r] of DRIVES) CarrierFittings.drive(mesh, x, y, r);
    mesh.mirror(() => {
      const at: Point = [POD.x, POD.y, POD.z0 - 10.42];
      mesh.at(
        Points.frame(at, [0, 1, 0], [0, 0, -1]),
        { depth: 1, lengthwise: true },
        () => EngineBell.add(mesh, 12.5, 13),
      );
    });
  }

  /** The main drive at x, y of radius `r`: plates round its mount, and a bell from its throat to the hull's end. */
  private static drive(
    mesh: FittingMesh,
    x: number,
    y: number,
    r: number,
  ): void {
    FittingSkins.tube(mesh, [x, y], [THROAT + 0.3, -312.4], [r + 1, r], 16, {
      cell: 5.4,
      lift: 0.5,
      gap: 0.5,
      bevel: 0.16,
      seed: 650 + Math.round(x + y),
    });
    const from = THROAT - 0.42;
    const frame = Points.frame([x, y, from], [0, 1, 0], [0, 0, -1]);
    mesh.at(frame, { depth: 1, lengthwise: true }, () =>
      EngineBell.add(mesh, r + 1.6, from - AFT - 0.06),
    );
  }
}
