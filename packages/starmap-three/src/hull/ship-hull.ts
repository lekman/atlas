import type { ShipKind } from "@atlas/starmap";
import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from "three";

import { Seeded } from "../random";
import { SHIP_LENGTH } from "../ship-size";
import { HullClasses } from "./hull-classes";

/** A ship's hull as its group holds it, and where its engines end, in model units from its middle. */
export interface BuiltHull {
  /**
   * An unseen box the size of the hull, in metres, placed and scaled as
   * the hull draws: picking hits it, and `FleetHulls` draws the hull at
   * its transform.
   */
  hull: Mesh;
  aft: number;
  /** The ship's seed, from 0 up to 1, for its armour layout and lit windows. */
  seed: number;
}

const boxes = new Map<ShipKind, BoxGeometry>();
const unseen = new MeshBasicMaterial();
unseen.userData.shared = true;

/**
 * One ship's hull: its class's size in metres, scaled so it is
 * `SHIP_LENGTH` model units from nose to tail like every class, and seeded
 * from the ship's id, so the same agent always shows the same armour
 * layout and the same lit windows. The ship's group then scales it by the
 * class's size on the map. The hull itself draws with every other hull of
 * its class in `FleetHulls`.
 */
export class ShipHull {
  /** The hull for the ship `id` of kind `kind`. */
  static make(id: string, kind: ShipKind): BuiltHull {
    const box = HullClasses.bounds(kind);
    const metres = SHIP_LENGTH / (box.max.z - box.min.z);
    const hull = new Mesh(ShipHull.box(kind), unseen);
    hull.visible = false;
    hull.scale.setScalar(metres);
    hull.position.z = -((box.max.z + box.min.z) / 2) * metres;
    const seed = new Seeded(Seeded.hash(id)).next();
    return { hull, aft: -SHIP_LENGTH / 2, seed };
  }

  /** The class's bounding box as a shared geometry, in metres. */
  private static box(kind: ShipKind): BoxGeometry {
    let geometry = boxes.get(kind);
    if (!geometry) {
      const bounds = HullClasses.bounds(kind);
      const size = bounds.getSize(new Vector3());
      const middle = bounds.getCenter(new Vector3());
      geometry = new BoxGeometry(size.x, size.y, size.z);
      geometry.translate(middle.x, middle.y, middle.z);
      geometry.computeBoundingBox();
      geometry.userData.shared = true;
      boxes.set(kind, geometry);
    }
    return geometry;
  }
}
