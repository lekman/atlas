// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { OreForm } from "@atlas/starmap";
import {
  type BufferGeometry,
  CylinderGeometry,
  Object3D,
  Vector3,
} from "three";

import { Seeded } from "../random";
import { RockShape } from "./rock-shape";

/** How many clusters of ore stand out of a rock, and the pieces in one. */
const CLUSTERS = 7;
const PIECES: Readonly<Record<OreForm, number>> = { metal: 4, crystal: 6 };

const UP = new Vector3(0, 1, 0);

/**
 * The ore that stands out of a rock: clusters of rounded nuggets for a
 * metal, or of pointed six-sided crystals that lean out from a middle.
 */
export class OreShape {
  /** The pieces of ore on the rock of this seed, each placed on its surface. */
  static pieces(form: OreForm, seed: number): BufferGeometry[] {
    const random = new Seeded(Math.round(seed * 4001) + 29);
    const radius = RockShape.radius(seed);
    const pieces: BufferGeometry[] = [];
    for (let c = 0; c < CLUSTERS; c++) {
      const middle = new Vector3(...random.direction());
      const grown = random.between(0.6, 1.15);
      for (let i = 0; i < PIECES[form]; i++) {
        const spread = i === 0 ? 0 : form === "metal" ? 0.28 : 0.16;
        const out = new Vector3(...random.direction())
          .multiplyScalar(spread)
          .add(middle)
          .normalize();
        // Pieces away from the middle are smaller, and crystals lean away from it.
        const size = grown * (i === 0 ? 1 : random.between(0.35, 0.75));
        const lean = out
          .clone()
          .addScaledVector(middle, -0.72 * (form === "crystal" ? 1 : 0))
          .normalize();
        pieces.push(
          form === "metal"
            ? OreShape.nugget(random, out, radius(out), size)
            : OreShape.crystal(random, out, lean, radius(out), size),
        );
      }
    }
    return pieces;
  }

  /** A lump of metal half sunk in the rock. */
  private static nugget(
    random: Seeded,
    out: Vector3,
    radius: number,
    size: number,
  ): BufferGeometry {
    const lump = RockShape.geometry(random.between(1, 40), 2);
    const place = new Object3D();
    place.position.copy(out).multiplyScalar(radius - 0.03);
    place.rotation.set(random.between(0, 6), random.between(0, 6), 0);
    place.scale.set(0.15, 0.1, 0.13).multiplyScalar(size);
    place.updateMatrix();
    return lump.applyMatrix4(place.matrix).toNonIndexed();
  }

  /** A crystal standing out of the rock along `lean`, with a pointed tip. */
  private static crystal(
    random: Seeded,
    out: Vector3,
    lean: Vector3,
    radius: number,
    size: number,
  ): BufferGeometry {
    const width = random.between(0.055, 0.085) * size;
    const length = random.between(0.42, 0.62) * size;
    const prism = new CylinderGeometry(0, width, length, 6, 2);
    prism.deleteAttribute("uv");
    // The middle ring goes up to where the tip starts, nearly as wide as the foot.
    const position = prism.attributes.position!;
    for (let i = 0; i < position.count; i++)
      if (Math.abs(position.getY(i)) < length * 0.01)
        position.setXYZ(
          i,
          position.getX(i) * 1.8,
          length * 0.26,
          position.getZ(i) * 1.8,
        );
    const place = new Object3D();
    place.quaternion.setFromUnitVectors(UP, lean);
    place.position
      .copy(out)
      .multiplyScalar(radius - 0.05)
      .addScaledVector(lean, length / 2);
    place.updateMatrix();
    const crystal = prism.applyMatrix4(place.matrix).toNonIndexed();
    crystal.computeVertexNormals();
    return crystal;
  }
}
