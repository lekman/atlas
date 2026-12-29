// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { Frustum, Matrix4, Sphere, Vector3 } from "three";

import { FleetFittings } from "./hull/fittings/fleet-fittings";
import { HullClose } from "./hull/fittings/hull-close";
import { FleetHulls, type HullSlot } from "./hull/fleet-hulls";
import { HullDetail, type HullLevel } from "./hull/hull-detail";
import type { ShipParts } from "./ship-model";
import { ShipPose } from "./ship-pose";
import { SHIP_LENGTH, type ShipView } from "./ship-size";

/** A sphere this many hull lengths across holds every class, the carrier's deck included. */
const REACH = 0.6;

/**
 * Hands each ship's hull to `FleetHulls` every frame, at the detail level
 * its length on screen calls for, and leaves out hulls outside the view.
 * The length on screen comes from the hull's depth along the camera's
 * view, as a perspective projection scales it, so a hull at the edge of
 * the view is not measured smaller than it draws.
 * Without a view, as in tests, every hull draws at full detail.
 * A hull at the closest level and long enough on screen also draws its
 * close-up fittings, in `FleetFittings`.
 */
export class ShipHulls {
  /** The instanced meshes every hull draws in. */
  readonly fleet = new FleetHulls();
  /** The instanced meshes the close-up fittings draw in. */
  readonly fittings = new FleetFittings();
  private readonly levels = new Map<string, HullLevel>();
  private readonly frustum = new Frustum();
  private readonly sphere = new Sphere();
  private readonly facing = new Vector3();
  private readonly ahead = new Vector3();

  /** `view` is the camera and view size the ships are seen through. */
  constructor(private readonly view?: ShipView) {}

  /** Draws the hulls of `ships`, posed for this frame and named by id. */
  draw(ships: Iterable<ShipParts>): void {
    const camera = this.aim();
    const slots: HullSlot[] = [];
    const seen = new Set<string>();
    for (const ship of ships) {
      const { group, hull } = ship;
      seen.add(group.name);
      const length = SHIP_LENGTH * group.scale.x;
      this.sphere.set(group.position, length * REACH);
      if (camera && !this.frustum.intersectsSphere(this.sphere)) {
        ship.close = 0;
        ShipPose.fade(ship);
        continue;
      }
      const pixels = camera
        ? HullDetail.pixels(
            length,
            this.ahead
              .subVectors(group.position, camera.position)
              .dot(this.facing),
            camera.fov,
            this.view!.size.height,
          )
        : Number.POSITIVE_INFINITY;
      const level = HullDetail.level(pixels, this.levels.get(group.name));
      this.levels.set(group.name, level);
      ship.close = camera && level === 0 ? HullClose.grow(pixels) : 0;
      ShipPose.fade(ship);
      group.updateMatrix();
      hull.updateMatrix();
      const matrix = new Matrix4().multiplyMatrices(group.matrix, hull.matrix);
      slots.push({
        kind: ship.kind,
        level,
        matrix,
        band: ship.band,
        seed: ship.seed,
        grow: ship.close,
        thrust: ship.thrust,
      });
    }
    for (const id of this.levels.keys())
      if (!seen.has(id)) this.levels.delete(id);
    this.fleet.draw(slots);
    this.fittings.draw(slots);
  }

  /** The view's camera, with the facing and frustum this frame measures against; none without a view. */
  private aim() {
    const camera = this.view?.camera;
    if (camera) {
      camera.updateMatrixWorld();
      camera.getWorldDirection(this.facing);
      this.frustum.setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    }
    return camera;
  }

  /** How many hulls drew at each level last frame, as `kind:level`. */
  counts(): Record<string, number> {
    return Object.fromEntries(
      [...this.fleet.all].map(([key, mesh]) => [key, mesh.count]),
    );
  }
}
