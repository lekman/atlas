import { Frustum, Matrix4, Sphere } from "three";

import { FleetHulls, type HullSlot } from "./hull/fleet-hulls";
import { HullDetail, type HullLevel } from "./hull/hull-detail";
import type { ShipParts } from "./ship-model";
import { SHIP_LENGTH, type ShipView } from "./ship-size";

/** A sphere this many hull lengths across holds every class, the carrier's deck included. */
const REACH = 0.6;

/**
 * Hands each ship's hull to `FleetHulls` every frame, at the detail level
 * its length on screen calls for, and leaves out hulls outside the view.
 * Without a view, as in tests, every hull draws at full detail.
 */
export class ShipHulls {
  /** The instanced meshes every hull draws in. */
  readonly fleet = new FleetHulls();
  private readonly levels = new Map<string, HullLevel>();
  private readonly frustum = new Frustum();
  private readonly sphere = new Sphere();

  /** `view` is the camera and view size the ships are seen through. */
  constructor(private readonly view?: ShipView) {}

  /** Draws the hulls of `ships`, posed for this frame and named by id. */
  draw(ships: Iterable<ShipParts>): void {
    const camera = this.view?.camera;
    if (camera) {
      camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    }
    const slots: HullSlot[] = [];
    const seen = new Set<string>();
    for (const ship of ships) {
      const { group, hull } = ship;
      seen.add(group.name);
      const length = SHIP_LENGTH * group.scale.x;
      this.sphere.set(group.position, length * REACH);
      if (camera && !this.frustum.intersectsSphere(this.sphere)) continue;
      const pixels = camera
        ? HullDetail.pixels(
            length,
            camera.position.distanceTo(group.position),
            camera.fov,
            this.view!.size.height,
          )
        : Number.POSITIVE_INFINITY;
      const level = HullDetail.level(pixels, this.levels.get(group.name));
      this.levels.set(group.name, level);
      group.updateMatrix();
      hull.updateMatrix();
      const matrix = new Matrix4().multiplyMatrices(group.matrix, hull.matrix);
      slots.push({
        kind: ship.kind,
        level,
        matrix,
        band: ship.band,
        seed: ship.seed,
      });
    }
    for (const id of this.levels.keys())
      if (!seen.has(id)) this.levels.delete(id);
    this.fleet.draw(slots);
  }

  /** How many hulls drew at each level last frame, as `kind:level`. */
  counts(): Record<string, number> {
    return Object.fromEntries(
      [...this.fleet.all].map(([key, mesh]) => [key, mesh.count]),
    );
  }
}
