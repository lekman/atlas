// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { OreForm } from "@atlas/starmap";
import { type BufferGeometry, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { OreShape } from "./ore-shape";
import { RockShape } from "./rock-shape";

/** A whole asteroid as one geometry: its stone and the ore that stands out of it. */
export class RockGeometry {
  /** The asteroid of this seed. Its `aOre` attribute is 0 on stone and 1 on ore. */
  static build(form: OreForm, seed: number, detail: number): BufferGeometry {
    const stone = RockShape.geometry(seed, detail).toNonIndexed();
    const parts = [stone, ...OreShape.pieces(form, seed)];
    for (const [i, part] of parts.entries()) {
      const count = part.attributes.position!.count;
      part.setAttribute(
        "aOre",
        new Float32BufferAttribute(new Float32Array(count).fill(i ? 1 : 0), 1),
      );
    }
    const whole = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    return whole;
  }
}
