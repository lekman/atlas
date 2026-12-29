import type { BufferGeometry } from "three";

import type { HullLevel } from "./hull-detail";
import { HullKit } from "./hull-kit";
import { BOX_PROFILE, type Station } from "./hull-loft";

/**
 * The script's hull: the Hammer, an assault corvette 44 metres long, after
 * Starfall's `buildAssaultCorvette` (MIT, e01.ai). A heavy forward slab
 * tapers into a narrow tail spine, with a ram prow over the nose, a low
 * command block, hammerhead sponsons carrying twin barrels well outboard of
 * the hull, and two engine nacelles standing off the tail so sky shows
 * between them and the spine. From above it reads as a T.
 */
export class CorvetteHull {
  /** Nose to tail, in metres. */
  static readonly LENGTH = 44;

  /** The cross section every loft of this hull has: a chamfered box. */
  static readonly SECTION = BOX_PROFILE;

  /** The slab and its tail spine, from tail to nose. */
  static readonly SLAB: readonly Station[] = [
    { z: -15, w: 1.25, h: 1.25 },
    { z: -12.4, w: 1.5, h: 1.45 },
    { z: -8, w: 1.85, h: 1.85 },
    { z: -2, w: 3.3, h: 2.6 },
    { z: 2, w: 3.8, h: 2.85 },
    { z: 8, w: 3.5, h: 2.6 },
    { z: 13, w: 2.6, h: 2 },
    { z: 17.5, w: 1.7, h: 1.4 },
    { z: 22, w: 0.7, h: 0.62 },
  ];

  /** The ram prow over the nose. */
  static readonly PROW: readonly Station[] = [
    { z: 10.5, w: 2.5, h: 1.05, y: 0.5 },
    { z: 15, w: 1.9, h: 0.85, y: 0.5 },
    { z: 19, w: 1.15, h: 0.6, y: 0.5 },
    { z: 21.8, w: 0.42, h: 0.32, y: 0.5 },
  ];

  /** The starboard engine nacelle, its middle 5 metres out from the hull's. */
  static readonly NACELLE: readonly Station[] = [
    { z: -18.2, w: 1.95, h: 1.95, y: 0.4 },
    { z: -15, w: 2.05, h: 2.05, y: 0.4 },
    { z: -8, w: 1.45, h: 1.6, y: 0.4 },
    { z: -2, w: 1.2, h: 1.35, y: 0.4 },
    { z: 1.6, w: 0.8, h: 0.9, y: 0.4 },
  ];

  /** The hull in metres, nose along +z. */
  static geometry(level: HullLevel = 0): BufferGeometry {
    const kit = new HullKit(level, CorvetteHull.LENGTH);
    kit.loft(CorvetteHull.SLAB, "plate", 1);
    kit.loft(CorvetteHull.PROW, "plate", 0.95);
    kit.box([0, 2.85, 5.6], [2.1, 0.85, 4.2], "plate", 0.95);
    kit.box([0, 3.55, 8.4], [1, 0.35, 1.2], "window", 1);
    kit.box([0, 0.2, -18], [1.15, 1.15, 3], "dark", 0.5);
    kit.box([0, 0.2, -21.4], [0.8, 0.75, 0.5], "metal", 0.45);
    kit.mirror(() => {
      kit.box([4.9, 2.2, 8.6], [2, 1.05, 3.8], "plate", 0.85);
      kit.box([5.3, 0.4, 8.2], [1.5, 0.95, 2.8], "plate", 0.7);
      kit.tube([4.6, 2.2], [7.5, 9.1], [1.5, 1.25], "dark", 0.8);
      kit.tube([4.1, 2.35], [10, 13.6], [0.24, 0.2], "metal", 0.9);
      kit.tube([5.1, 2.35], [10, 13.6], [0.24, 0.2], "metal", 0.9);
      kit.loft(CorvetteHull.NACELLE, "plate", 0.9, undefined, 5);
      kit.tube([5, 0.4], [-19.6, -18.2], [1.6, 1.85], "dark", 0.6);
      kit.tube([5, 0.4], [-19.7, -19.6], [1.4, 1.4], "drive", 1);
      kit.box([3.4, 2.6, -15], [0.12, 1.5, 3], "dark", 0.6);
      kit.box([3.84, 1.1, -1], [0.12, 1.05, 3.4], "plate", 0.9);
    });
    return kit.build();
  }
}
