import type { BufferGeometry } from "three";

import { CarrierFlanks } from "./carrier-flanks";
import { CarrierPods } from "./carrier-pods";
import { CarrierSpine } from "./carrier-spine";
import type { HullLevel } from "./hull-detail";
import { HullKit, type Station } from "./hull-kit";
import type { Profile } from "./hull-loft";

/** The main hull's section: a flat belly, upright flanks for the armour, and a shoulder up to a flat back. */
export const ARMOUR: Profile = [
  [0.58, -1],
  [0.88, -0.82],
  [1, -0.5],
  [1, 0.42],
  [0.9, 0.7],
  [0.62, 0.92],
  [0.34, 1],
];

/**
 * The main hull's sections from stern to bow: where each sits, its half
 * width and height, and how far down it sits. The hull keeps its full
 * section along most of its length, then narrows and drops to a blunt
 * wedge at the bow.
 */
export const STATIONS: Station[] = [
  { z: -300, w: 50, h: 26, y: 0 },
  { z: -288, w: 58, h: 31, y: 0 },
  { z: -274, w: 62, h: 34, y: 0 },
  { z: 140, w: 62, h: 34, y: 0 },
  { z: 196, w: 56, h: 31, y: -1.5 },
  { z: 244, w: 44, h: 25, y: -3.5 },
  { z: 284, w: 30, h: 17, y: -6 },
  { z: 310, w: 20, h: 9, y: -9 },
];

/** The main drives at the stern: where each sits across the stern, and its radius. */
export const DRIVES = [
  [-28, 10, 10],
  [0, 10, 11],
  [28, 10, 10],
  [-15, -12, 9],
  [15, -12, 9],
] as const;

/** Where the hull ends: the tips of the two shrouds that flank the main drives. */
export const AFT = -324.4;
/** Where each main drive's mount ends and its throat glows, sheltered between the shrouds. */
export const THROAT = -318;

/**
 * The commander's hull: the Anvil, a 630-metre battle carrier. A long,
 * broad armoured hull tapers to a blunt wedge at the bow. Its flanks are
 * ribbed armour (`CarrierFlanks`), a raised spine runs along its back
 * (`CarrierSpine`), two flight pods ride alongside the rear half
 * (`CarrierPods`), and five drives cluster in an engine block at the stern.
 * The plating is worn grey with gunmetal frames; nothing on it takes a
 * status hue, so the status band is the only colour.
 */
export class CarrierHull {
  /** Nose to tail, in metres. */
  static readonly LENGTH = 630;

  /** The hull in metres, nose along +z. */
  static geometry(level: HullLevel = 0): BufferGeometry {
    const kit = new HullKit(level, CarrierHull.LENGTH);
    kit.loft(STATIONS, "plate", 1, ARMOUR);
    kit.box([0, -38, -40], [22, 5, 200], "plate", 0.8);
    CarrierFlanks.add(kit, level);
    CarrierSpine.add(kit, level);
    CarrierPods.add(kit, level);
    kit.box([0, 0, -304], [46, 26, 8], "gunmetal", 0.7);
    kit.mirror(() =>
      kit.box([47, 0, AFT + 10], [1.2, 24, 10], "gunmetal", 0.7),
    );
    for (const [x, y, r] of DRIVES)
      kit
        .tube([x, y], [THROAT, -312], [r + 1, r], "dark", 0.6, { sides: 14 })
        .tube([x, y], [THROAT - 0.4, THROAT], [r * 0.6, r * 0.6], "drive", 1, {
          sides: 14,
        });
    return kit.build();
  }
}
