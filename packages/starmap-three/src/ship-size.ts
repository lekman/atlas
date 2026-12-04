import type { PerspectiveCamera, Vector3 } from "three";

/** A ship model's length from nose tip to engine bell, in model units. */
export const SHIP_LENGTH = 2.925;

/**
 * The ship model's scale up close. A ship is then about 1.02 units long,
 * a twentieth of a planet's 20.5-unit width at the middle planet radius.
 */
export const SHIP_SCALE = 0.35;

/** The fewest screen pixels a ship's length covers, so it stays readable and clickable from afar. */
export const SHIP_FLOOR = 12;

/** The camera the ships are seen through, and the view's height in pixels. */
export interface ShipView {
  camera: PerspectiveCamera;
  size: { height: number };
}

/**
 * How large a ship draws. Up close it keeps its true scale; once that
 * would cover fewer than 12 pixels, it grows with its distance from the
 * camera so its length, status ring and beacon hold at about 12 pixels.
 * Plain arithmetic that allocates nothing, so it runs for every ship each frame.
 */
export class ShipSize {
  /**
   * The scale for a ship `distance` from a camera with a vertical field of
   * view of `fov` degrees, on a view `height` pixels tall. Up close its hull
   * class makes it `factor` times the frigate's length; from afar every
   * class holds at the same floor.
   */
  static scale(
    distance: number,
    fov: number,
    height: number,
    factor = 1,
  ): number {
    const perPixel =
      (2 * distance * Math.tan((fov * Math.PI) / 360)) / Math.max(1, height);
    return Math.max(SHIP_SCALE * factor, (SHIP_FLOOR * perPixel) / SHIP_LENGTH);
  }

  /** The scale for a ship at `position` seen through `view`, `factor` times the frigate's length up close; its true scale without a view. */
  static seen(
    position: Vector3,
    view: ShipView | undefined,
    factor = 1,
  ): number {
    if (!view) return SHIP_SCALE * factor;
    const distance = position.distanceTo(view.camera.position);
    return ShipSize.scale(distance, view.camera.fov, view.size.height, factor);
  }
}
