import type { HullLevel } from "./hull-detail";
import type { HullKit, Station } from "./hull-kit";
import type { Profile } from "./hull-loft";

/** The starboard flight pod: its middle out from the hull's, its half width and height, how far down it sits, and where it starts and ends along the hull. */
export const POD = { x: 104, w: 24, h: 19, y: -4, z0: -296, z1: -50 } as const;

/** The pylons that hold each pod out from the hull: where each starts and ends along the hull, and how far in and out it reaches. */
export const PYLONS = {
  spans: [
    [-250, -170],
    [-140, -60],
  ],
  x0: 56,
  x1: 88,
} as const;

/**
 * A rounded section, so the pod reads as a capsule. Its faces are narrow,
 * so no one face is wide enough to mirror the star as a blown-out patch.
 */
export const ROUND: Profile = [
  [0.38, -1],
  [0.72, -0.86],
  [0.94, -0.52],
  [1, -0.14],
  [1, 0.14],
  [0.94, 0.52],
  [0.72, 0.86],
  [0.38, 1],
];

/** The same section with fewer sides, for a pod seen from afar. */
const COARSE: Profile = [
  [0.5, -1],
  [1, -0.4],
  [1, 0.4],
  [0.5, 1],
];

/** The pod's sections from tail to nose: where each sits between the pod's ends, and its share of the pod's full width and height. */
export const KEYS = [
  [0, 0.55],
  [0.035, 0.86],
  [0.08, 1],
  [0.9, 1],
  [0.96, 0.94],
  [1, 0.84],
] as const;

/** Where the hoops that band the pod sit between its ends. */
const HOOPS = [0.16, 0.34, 0.52, 0.7, 0.86];

/**
 * The carrier's two flight pods: long rounded capsules alongside the rear
 * half of the hull, each held out on two short pylons. A pod opens forward
 * in a dark hangar mouth with a lit deck edge, carries a lit landing strip
 * along its back, and has its own drive at the stern. Up close hoops band
 * each pod; from afar the pod keeps its outline with fewer sides.
 */
export class CarrierPods {
  /** Adds both pods and their pylons to `kit` at detail `level`. */
  static add(kit: HullKit, level: HullLevel): void {
    kit.mirror(() => CarrierPods.side(kit, level));
  }

  /** The starboard pod and its pylons. */
  private static side(kit: HullKit, level: HullLevel): void {
    const { x, w, h, y, z0, z1 } = POD;
    const at = (t: number) => z0 + t * (z1 - z0);
    const stations: Station[] = KEYS.map(([t, k]) => ({
      z: at(t),
      w: w * k,
      h: h * k,
      y,
    }));
    kit.loft(stations, "plate", 1, level === 2 ? COARSE : ROUND, x);
    const { spans, x0, x1 } = PYLONS;
    for (const [a, b] of spans)
      kit.box(
        [(x0 + x1) / 2, y, (a + b) / 2],
        [(x1 - x0) / 2, 5, (b - a) / 2],
        "gunmetal",
        0.7,
      );
    if (level === 2) return;
    kit.box(
      [x, y + h - 0.2, at(0.5)],
      [0.8, 0.3, (z1 - z0) * 0.36],
      "window",
      1,
    );
    if (level === 1) return;
    for (const t of HOOPS)
      kit.loft(
        [
          { z: at(t) - 1.6, w: w + 0.8, h: h + 0.8, y },
          { z: at(t) + 1.6, w: w + 0.8, h: h + 0.8, y },
        ],
        "gunmetal",
        0.8,
        ROUND,
        x,
      );
    const front = z1 + 0.2;
    kit.box([x, y + 1, front], [w * 0.56, h * 0.46, 0.6], "dark", 0.35);
    kit.box([x, y - h * 0.42, front + 0.4], [w * 0.5, 0.5, 0.4], "window", 1);
    kit.tube([x, y], [z0 - 10, z0 + 2], [10, 8.5], "dark", 0.6, { sides: 14 });
    kit.tube([x, y], [z0 - 10.4, z0 - 10], [8.2, 8.2], "drive", 1, {
      sides: 14,
    });
  }
}
