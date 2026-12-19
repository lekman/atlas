// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CylinderGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { HULL_LEVELS, type HullLevel } from "./hull-detail";
import { HullLoft, type Profile, type Station } from "./hull-loft";

export type { Station } from "./hull-loft";

/**
 * What a part is made of, as the hull shader reads it from each vertex:
 * how dark, how bright it glows (a window at 0.25, a drive at 0.9), and how
 * much metal and roughness it adds to the plating. Gunmetal is a darker
 * grey plate, for frames and armour that stand apart from the bare plating.
 */
export const FINISH = {
  plate: [0, 0, 0, 0],
  gunmetal: [0.42, 0, 0.22, 0.04],
  dark: [0.8, 0, 0.1, 0.2],
  metal: [0.3, 0, 0.35, -0.1],
  window: [0, 0.25, 0, 0],
  drive: [0, 0.9, 0, 0],
} as const;
/** The name of a finish a part can have. */
export type Finish = keyof typeof FINISH;

/**
 * A small kit for building hulls in metres, nose along +z, after the
 * primitives Starfall's ship library builds its hulls from (MIT, e01.ai):
 * lofts through cross sections, boxes and tubes, mirrored to both sides.
 * Every part carries its finish and cavity light for the hull shader.
 * At a coarser `level` the kit leaves out parts that are short against
 * the hull's `length` and builds tubes with fewer sides.
 */
export class HullKit {
  private readonly parts: BufferGeometry[] = [];

  /** A kit for a hull `length` metres long, at detail `level`. */
  constructor(
    private readonly level: HullLevel = 0,
    private readonly length = 0,
  ) {}

  /** A hull lofted through `stations` with the shape of `profile`, its middle `x` metres to the right. */
  loft(
    stations: readonly Station[],
    finish: Finish,
    ao: number,
    profile?: Profile,
    x = 0,
  ): this {
    return this.add(HullLoft.geometry(stations, profile, x), finish, ao);
  }

  /** A box centred at x, y, z with half sizes hx, hy, hz. */
  box(
    at: readonly [number, number, number],
    half: readonly [number, number, number],
    finish: Finish,
    ao: number,
  ): this {
    const geometry = new BoxGeometry(half[0] * 2, half[1] * 2, half[2] * 2);
    return this.add(geometry.translate(...at), finish, ao);
  }

  /** A tube from z0 to z1 at x, y, its radius going from r0 to r1; along y when `upright`. */
  tube(
    at: readonly [number, number],
    z: readonly [number, number],
    r: readonly [number, number],
    finish: Finish,
    ao: number,
    options: { sides?: number; upright?: boolean } = {},
  ): this {
    const [z0, z1] = z;
    const geometry = new CylinderGeometry(
      r[1],
      r[0],
      z1 - z0,
      Math.min(options.sides ?? 12, HULL_LEVELS[this.level].sides),
    );
    if (options.upright) geometry.translate(at[0], (z0 + z1) / 2, at[1]);
    else geometry.rotateX(Math.PI / 2).translate(at[0], at[1], (z0 + z1) / 2);
    return this.add(geometry, finish, ao);
  }

  /** Builds the parts `draw` adds on the right, and their mirror image on the left. */
  mirror(draw: () => void): this {
    const from = this.parts.length;
    draw();
    for (const part of this.parts.slice(from))
      this.parts.push(HullKit.mirrored(part));
    return this;
  }

  /** Every part merged into one geometry, with the finish and cavity light on each vertex. */
  build(): BufferGeometry {
    const merged = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts.length = 0;
    return merged;
  }

  private add(geometry: BufferGeometry, finish: Finish, ao: number): this {
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new Vector3());
    const least = this.length * HULL_LEVELS[this.level].drop;
    if (Math.max(size.x, size.y, size.z) < least) {
      geometry.dispose();
      return this;
    }
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    flat.deleteAttribute("uv");
    const count = flat.getAttribute("position").count;
    const mask = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) mask.set(FINISH[finish], i * 4);
    flat.setAttribute("aMask", new BufferAttribute(mask, 4));
    flat.setAttribute(
      "aAO",
      new BufferAttribute(new Float32Array(count).fill(ao), 1),
    );
    this.parts.push(flat);
    return this;
  }

  /** `part` reflected across the hull's middle, its triangles turned so they still face out. */
  private static mirrored(part: BufferGeometry): BufferGeometry {
    const copy = part.clone().scale(-1, 1, 1);
    for (const attribute of Object.values(copy.attributes)) {
      const { array, itemSize } = attribute;
      for (let t = 0; t < attribute.count; t += 3)
        for (let c = 0; c < itemSize; c++) {
          const a = (t + 1) * itemSize + c;
          const b = (t + 2) * itemSize + c;
          [array[a], array[b]] = [array[b]!, array[a]!];
        }
    }
    return copy;
  }
}
