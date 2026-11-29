/**
 * How the camera moves between shots: it blends from where it is over
 * min(8, 3 + distance ÷ 420) seconds on a smoothstep curve. A linear chase
 * lagged behind fast ships, so the curve eases in and out.
 */
export class Blend {
  /** Seconds to move the camera this far. */
  static duration(distance: number): number {
    return Math.min(8, 3 + distance / 420);
  }

  /** How far through a blend, 0 to 1, eased in and out. */
  static ease(elapsed: number, duration: number): number {
    const t = Math.min(1, Math.max(0, elapsed / duration));
    return t * t * (3 - 2 * t);
  }
}
