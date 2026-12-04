import type { ShipKind } from "@atlas/starmap";
import type { BufferGeometry } from "three";

import { CarrierHull } from "./carrier-hull";
import { CorvetteHull } from "./corvette-hull";
import { FrigateHull } from "./frigate-hull";

/** One hull class: its name, its length in metres, and how to build it. */
export interface HullClass {
  name: string;
  length: number;
  build: () => BufferGeometry;
}

/** The hull each kind of worker flies. */
const CLASSES: Record<ShipKind, HullClass> = {
  script: {
    name: "Hammer assault corvette",
    length: CorvetteHull.LENGTH,
    build: CorvetteHull.geometry,
  },
  agent: {
    name: "Ion frigate",
    length: FrigateHull.LENGTH,
    build: FrigateHull.geometry,
  },
  commander: {
    name: "Anvil carrier",
    length: CarrierHull.LENGTH,
    build: CarrierHull.geometry,
  },
};

const built = new Map<ShipKind, BufferGeometry>();

/**
 * The hull classes, after Starfall's ship library (MIT, e01.ai). A script
 * flies the Hammer corvette, an agent the Ion frigate and the commander the
 * Anvil carrier. On the map a hull's length follows the square root of its
 * real length, measured from the frigate, so the commander stands out
 * without dwarfing a planet: a script draws about 0.6 times the frigate's
 * length, and the commander about 2.4 times.
 */
export class HullClasses {
  /** The class a kind of worker flies. */
  static of(kind: ShipKind): HullClass {
    return CLASSES[kind];
  }

  /** How many times the frigate's map length the class draws. */
  static factor(kind: ShipKind): number {
    return Math.sqrt(CLASSES[kind].length / FrigateHull.LENGTH);
  }

  /** A copy of the class's hull in metres, built once and copied for each ship. */
  static geometry(kind: ShipKind): BufferGeometry {
    let geometry = built.get(kind);
    if (!geometry) {
      geometry = CLASSES[kind].build();
      geometry.computeBoundingBox();
      built.set(kind, geometry);
    }
    return geometry.clone();
  }
}
