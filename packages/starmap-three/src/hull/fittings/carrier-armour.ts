import { FLANK, GAP, PLATES, ROWS } from "../carrier-flanks";
import { ARMOUR, STATIONS } from "../carrier-hull";
import { KEYS, POD, ROUND } from "../carrier-pods";
import { RIDGE, STATIONS as SPINE, TOP } from "../carrier-spine";
import type { FittingMesh } from "./fitting-mesh";
import type { Plating } from "./fitting-plates";
import { FittingSkins } from "./fitting-skins";

/** The carrier's plating: plates about fourteen metres across, a metre proud of the skin. */
const PLATING: Plating = {
  cell: 14,
  lift: 1.05,
  gap: 1,
  bevel: 0.34,
  seed: 630,
  scorch: [-300, -215],
  bare: 0.025,
};

/**
 * The Anvil carrier's armour up close: plates over the main hull, the
 * belly keel, the spine, the bridge and both flight pods, and smaller
 * plates cut into each long armour plate of the flanks. Every number is
 * the hull's own, from the files that build it.
 */
export class CarrierArmour {
  /** Adds the armour to `mesh`. */
  static add(mesh: FittingMesh): void {
    FittingSkins.loft(mesh, STATIONS, ARMOUR, PLATING);
    FittingSkins.loft(mesh, SPINE, RIDGE, {
      ...PLATING,
      cell: 9,
      lift: 0.8,
      seed: 631,
    });
    FittingSkins.box(mesh, [0, -38, -40], [22, 5, 200], ["x+", "x-", "y-"], {
      ...PLATING,
      seed: 632,
    });
    FittingSkins.box(
      mesh,
      [0, TOP + 6, -140],
      [14, 6, 30],
      ["x+", "x-", "y+", "z+", "z-"],
      { ...PLATING, cell: 7, lift: 0.7, seed: 633 },
    );
    FittingSkins.box(
      mesh,
      [0, 0, -304],
      [46, 26, 8],
      ["x+", "x-", "y+", "y-"],
      { ...PLATING, cell: 8, seed: 634 },
    );
    mesh.mirror(() => {
      CarrierArmour.flank(mesh);
      const stations = KEYS.map(([t, k]) => ({
        z: POD.z0 + t * (POD.z1 - POD.z0),
        w: POD.w * k,
        h: POD.h * k,
        y: POD.y,
      }));
      FittingSkins.loft(
        mesh,
        stations,
        ROUND,
        { ...PLATING, cell: 11, lift: 0.9, seed: 635 },
        POD.x,
      );
    });
  }

  /** Smaller plates over the outer face of each long armour plate of the starboard flank. */
  private static flank(mesh: FittingMesh): void {
    const { x, z0, z1 } = FLANK;
    const length = (z1 - z0 - (PLATES - 1) * GAP) / PLATES;
    for (let p = 0; p < PLATES; p++) {
      const z = z0 + p * (length + GAP) + length / 2;
      ROWS.forEach(([y, h], row) => {
        FittingSkins.box(mesh, [x + 1.2, y, z], [1.4, h, length / 2], ["x+"], {
          ...PLATING,
          cell: 6.5,
          lift: 0.7,
          gap: 0.7,
          bevel: 0.26,
          seed: 640 + p * 3 + row,
        });
      });
    }
  }
}
