import type { ShipKind } from "@atlas/starmap";
import type { BufferGeometry } from "three";

import { HullClasses } from "../hull-classes";
import { CarrierFittings } from "./carrier-fittings";
import { CorvetteFittings } from "./corvette-fittings";
import { FittingMesh } from "./fitting-mesh";
import { FrigateFittings } from "./frigate-fittings";

/** What each class adds to a mesh for its close-up. */
const BUILD: Record<ShipKind, (mesh: FittingMesh) => void> = {
  script: CorvetteFittings.add,
  agent: FrigateFittings.add,
  commander: CarrierFittings.add,
};

/**
 * The close-up fittings of each hull class, in metres on the hull's own
 * axes and origin: the corvette's, the frigate's and the carrier's. They
 * are laid out from fixed seeds, so every build of a class is the same.
 * No fitting reaches past the hull's nose or tail: a plate that would
 * stand a few centimetres proud of either end is pressed flat against it,
 * so a class is exactly as long close up as it is from afar.
 */
export class HullFittings {
  /** A class's fittings as a new geometry. The caller keeps and frees it; `FleetFittings` builds one for each class it draws. */
  static geometry(kind: ShipKind): BufferGeometry {
    const mesh = new FittingMesh();
    BUILD[kind](mesh);
    const geometry = mesh.build();
    const { min, max } = HullClasses.bounds(kind);
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++)
      position.setZ(i, Math.max(min.z, Math.min(max.z, position.getZ(i))));
    geometry.computeBoundingBox();
    return geometry;
  }
}
