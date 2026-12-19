// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { ShipKind } from "@atlas/starmap";
import type { Box3, BufferGeometry } from "three";

import { CarrierHull } from "./carrier-hull";
import { CorvetteHull } from "./corvette-hull";
import { FrigateHull } from "./frigate-hull";
import type { HullLevel } from "./hull-detail";

/** One hull class: its name, its length in metres, and how to build it. */
export interface HullClass {
  name: string;
  length: number;
  build: (level: HullLevel) => BufferGeometry;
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

const built = new Map<string, BufferGeometry>();

/**
 * The hull classes. A script flies the Hammer corvette and an agent the Ion
 * frigate, both after Starfall's ship library (MIT, e01.ai); the commander
 * flies the Anvil carrier, Atlas's own design. On the map a hull's length follows the square root of its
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

  /** A copy of the class's hull in metres at detail `level`, built once and copied for each use. */
  static geometry(kind: ShipKind, level: HullLevel = 0): BufferGeometry {
    return HullClasses.built(kind, level).clone();
  }

  /** The box around the class's full hull, in metres. */
  static bounds(kind: ShipKind): Box3 {
    return HullClasses.built(kind, 0).boundingBox!;
  }

  private static built(kind: ShipKind, level: HullLevel): BufferGeometry {
    const key = `${kind}:${level}`;
    let geometry = built.get(key);
    if (!geometry) {
      geometry = CLASSES[kind].build(level);
      geometry.computeBoundingBox();
      built.set(key, geometry);
    }
    return geometry;
  }
}
