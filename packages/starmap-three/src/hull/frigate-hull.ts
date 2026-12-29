import type { BufferGeometry } from "three";

import type { HullLevel } from "./hull-detail";
import { HullKit, type Station } from "./hull-kit";

/** Starfall's slim hull section: a notch along each flank under a rounded back. */
const SLIM = [
  [0.36, -1],
  [0.78, -0.78],
  [1, -0.28],
  [1, 0.1],
  [0.72, 0.2],
  [0.72, 0.36],
  [0.98, 0.46],
  [0.8, 0.76],
  [0.34, 0.98],
  [0.06, 1],
] as const;

/** Half the hull's length. */
const HALF = 54;

/**
 * The hull's sections from tail (0) to nose (1): half width, half height,
 * and how far down it sits. The tail narrows and drops, so the three
 * drives stand clear of it and show from behind.
 */
const KEYS = [
  [0, 3.4, 4.6, -3.2],
  [0.08, 11.5, 9.2, -0.8],
  [0.3, 12.4, 9.8, -0.5],
  [0.52, 11, 8.6, -0.6],
  [0.66, 8.4, 6.6, -1.4],
  [0.8, 5.4, 4.4, -2.2],
  [0.92, 3, 2.6, -2.8],
  [1, 0.7, 0.7, -3],
] as const;

/**
 * The agent's hull: the Ion Frigate, 108 metres, after Starfall's
 * `buildIonFrigate` (MIT, e01.ai). One spinal ion cannon is the ship; a thin
 * hull is slung under it, with ribbed capacitor banks along the barrel,
 * accelerator rings that say "beam weapon", two engine outriggers and a
 * dorsal pylon. The bridge sits off to starboard and a sponson hangs out to
 * port, so the outline is not a mirror image.
 */
export class FrigateHull {
  /** Nose to tail, in metres. */
  static readonly LENGTH = 108;

  /** The hull's cross section, for what is laid over its skin. */
  static readonly SECTION = SLIM;

  /** The hull's cross sections from tail to nose, in metres. */
  static stations(): Station[] {
    return KEYS.map(([t, w, h, y]) => ({ z: (t * 2 - 1) * HALF, w, h, y }));
  }

  /** The hull in metres, nose along +z. */
  static geometry(level: HullLevel = 0): BufferGeometry {
    const kit = new HullKit(level, FrigateHull.LENGTH);
    kit.loft(FrigateHull.stations(), "plate", 1, SLIM);
    kit.tube([0, 2.6], [-29.7, 36], [5.4, 4.4], "plate", 0.9, { sides: 14 });
    for (let k = 0; k < 7; k++) {
      const z = -21.7 + (k / 6) * 57.7;
      const r = 6.6 - (k / 6) * 1.2;
      kit.tube([0, 2.6], [z, z + 2.4], [r, r], "metal", 0.6, { sides: 14 });
      kit.tube(
        [0, 2.6],
        [z + 2.4, z + 3.1],
        [r * 1.06, r * 0.98],
        "dark",
        0.45,
      );
    }
    kit.tube([0, 2.6], [36, 45], [4.6, 6.2], "plate", 0.9, { sides: 14 });
    kit.tube([0, 2.6], [45, 48.4], [6.2, 5.6], "metal", 0.95, { sides: 14 });
    kit.tube([0, 2.6], [48.4, 48.6], [3, 3], "dark", 1, { sides: 14 });
    kit.mirror(() => {
      kit.tube([8.2, 3.2], [-35, -1], [2.6, 2.4], "plate", 0.8, { sides: 9 });
      for (let k = 0; k < 9; k++)
        kit.box([8.2, 3.2, -32 + k * 3.4], [3, 3, 0.5], "dark", 0.55);
      kit.box([7.5, 1, -30], [4.6, 4.4, 18], "plate", 0.85);
      kit.box([7.5, 1, -10], [3.4, 3.4, 6], "plate", 0.8);
      kit.tube([7.5, 1], [-50.5, -48], [3.6, 3.2], "dark", 0.6);
      kit.tube([7.5, 1], [-50.7, -50.5], [3.2, 3.2], "drive", 1);
    });
    kit.box([0, 6.5, -34], [3.2, 3.6, 12], "plate", 0.82);
    kit.tube([0, 6.5], [-48.2, -46], [2.8, 2.4], "dark", 0.6);
    kit.tube([0, 6.5], [-48.4, -48.2], [2.4, 2.4], "drive", 1);
    kit.box([4.2, 8.4, 6], [3, 2.4, 6.5], "plate", 0.9);
    kit.box([4.2, 9.2, 12.55], [2.6, 0.9, 0.08], "window", 1);
    kit.tube([-4, 8.6], [8.6, 16], [0.5, 0.3], "metal", 0.8, { upright: true });
    kit.box([0, -8.4, -26], [7.5, 0.2, 12], "dark", 0.6);
    kit.box([-14.5, -1, -4], [3.2, 3, 11], "plate", 0.86);
    kit.box([-11.4, -1, -4], [0.6, 1.6, 2], "dark", 0.6);
    return kit.build();
  }
}
