import type { BufferGeometry } from "three";

import type { HullLevel } from "./hull-detail";
import { HullKit, type Station } from "./hull-kit";

/** Starfall's barge section: a flat belly, a notch along each flank, a flat top. */
const BARGE = [
  [0, -1],
  [0.64, -1],
  [0.9, -0.78],
  [1, -0.4],
  [1, -0.04],
  [0.84, 0.08],
  [0.84, 0.26],
  [1, 0.36],
  [0.99, 0.64],
  [0.94, 0.84],
  [0.88, 1],
] as const;

/** Half the hull's length. */
const HALF = 315;

/** The hull's sections from tail (0) to nose (1): half width, half height, and how far down it sits. */
const KEYS = [
  [0, 40, 12, -2],
  [0.02, 76, 19, -5],
  [0.05, 100, 23, -3],
  [0.12, 110, 24, -3],
  [0.55, 112, 24, -3],
  [0.62, 108, 23, -3],
  [0.76, 92, 21, -3],
  [0.86, 70, 17, -3],
  [0.94, 42, 11, -4],
  [0.98, 20, 6, -5],
  [1, 6, 3, -6],
] as const;

/** The flight deck's lanes across the ship, with the launch canyons between them. */
const LANES = [
  [-120, -80],
  [-44, 44],
  [80, 120],
] as const;

/** The deck's three levels: where each starts and ends along the ship, and how high its top is. */
const DECKS = [
  [-252, -30, 34],
  [-30, 104, 46],
  [104, 268, 34],
] as const;

/** Where the hull's top is, which the decks stand on. */
const BED = 21;

/**
 * The commander's hull: the Anvil, a 630-metre carrier, after Starfall's
 * `buildCarrier` (MIT, e01.ai). A flat-bottomed barge with a keel block
 * under it, a flight deck in three levels that overhangs the hull, two
 * launch canyons lit along their floors from bow to stern, a tall island to
 * starboard, a sponson out to port, and a notch in the starboard stern.
 */
export class CarrierHull {
  /** Nose to tail, in metres. */
  static readonly LENGTH = 630;

  /** The hull in metres, nose along +z. */
  static geometry(level: HullLevel = 0): BufferGeometry {
    const kit = new HullKit(level, CarrierHull.LENGTH);
    const stations: Station[] = KEYS.map(([t, w, h, y]) => ({
      z: (t * 2 - 1) * HALF,
      w,
      h,
      y,
    }));
    kit.loft(stations, "plate", 1, BARGE);
    kit.box([0, -39, -20], [34, 6, 176], "plate", 0.8);
    kit.box([0, -34, 176], [24, 10, 40], "plate", 0.86);
    for (const [z0, z1, top] of DECKS)
      for (const [x0, x1] of LANES) {
        const notch = x0 === 80 && z0 === -252;
        const height = notch ? top - 12 : top;
        kit.box(
          [(x0 + x1) / 2, (BED + height) / 2, notch ? -100 : (z0 + z1) / 2],
          [(x1 - x0) / 2, (height - BED) / 2, notch ? 122 : (z1 - z0) / 2],
          "plate",
          0.9,
        );
      }
    kit.mirror(() => {
      kit.box([62, BED + 0.4, 8], [1.2, 0.4, 250], "window", 1);
      kit.box([36, -37, -20], [3.5, 8, 168], "plate", 0.82);
      kit.box([52, -30, 90], [6, 5, 74], "plate", 0.84);
      for (const x of [18, 54])
        kit
          .tube([x, -4], [-322, -315], [11, 9], "dark", 0.6)
          .tube([x, -4], [-322.4, -322], [8.5, 8.5], "drive", 1);
    });
    kit.box([100, 86, 10], [12, 40, 34], "plate", 0.9);
    kit.box([100, 112, 10], [12.2, 3, 34.2], "window", 1);
    kit.tube([100, 10], [126, 134], [9, 9], "metal", 0.8, { upright: true });
    kit.tube([92, -6], [126, 150], [0.8, 0.5], "metal", 0.8, { upright: true });
    kit.box([-146, 14, -40], [20, 9, 36], "plate", 0.86);
    kit.box([-121, 14, -40], [6, 2.5, 8], "dark", 0.6);
    kit.box([0, -2, -300], [70, 16, 16], "dark", 0.7);
    return kit.build();
  }
}
