import type { ShipKind } from "@atlas/starmap";
import type { InstancedMesh } from "three";

import { Seeded } from "../random";
import { SHIP_LENGTH } from "../ship-size";
import { HullClasses } from "./hull-classes";
import { HullInstances } from "./hull-instances";
import { HullMaterial } from "./hull-material";

/** A ship's hull, and where its engines end, in model units from its middle. */
export interface BuiltHull {
  hull: InstancedMesh;
  aft: number;
}

/**
 * One ship's hull: its class's geometry in metres, scaled so it is
 * `SHIP_LENGTH` model units from nose to tail like every class, and seeded
 * from the ship's id, so the same agent always shows the same armour
 * layout and the same lit windows. The ship's group then scales it by the
 * class's size on the map.
 */
export class ShipHull {
  /** The hull for the ship `id` of kind `kind`. */
  static make(id: string, kind: ShipKind): BuiltHull {
    const geometry = HullClasses.geometry(kind);
    const box = geometry.boundingBox!;
    const metres = SHIP_LENGTH / (box.max.z - box.min.z);
    const hull = HullInstances.make(
      geometry,
      HullMaterial.shared(),
      1,
      HullClasses.of(kind).length / 2,
    );
    hull.scale.setScalar(metres);
    hull.position.z = -((box.max.z + box.min.z) / 2) * metres;
    HullInstances.seed(hull, 0, new Seeded(Seeded.hash(id)).next());
    return { hull, aft: -SHIP_LENGTH / 2 };
  }
}
