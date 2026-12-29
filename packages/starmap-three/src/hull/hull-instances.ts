import {
  type BufferGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
} from "three";

/** The per-ship attributes the hull shader reads, and how many numbers each holds. */
const ATTRIBUTES = { aBand: 3, aSeed: 1, aHullR: 1, aLive: 2 } as const;

/**
 * Hulls drawn as instances of one geometry, with the per-ship values
 * Starfall's fleet renderer gives each instance (MIT, e01.ai): here the
 * band's colour, a seed and the hull's radius in metres.
 */
export class HullInstances {
  /** An instanced mesh of `geometry` with room for `count` ships of hull radius `radius` metres. */
  static make(
    geometry: BufferGeometry,
    material: Material,
    count: number,
    radius: number,
  ): InstancedMesh {
    for (const [name, size] of Object.entries(ATTRIBUTES)) {
      const values = new Float32Array(count * size);
      if (name === "aHullR") values.fill(radius);
      geometry.setAttribute(name, new InstancedBufferAttribute(values, size));
    }
    return new InstancedMesh(geometry, material, count);
  }

  /** Paints instance `index` with a band of `colour`, a hex number in sRGB. */
  static paint(mesh: InstancedMesh, index: number, colour: number): void {
    const band = mesh.geometry.getAttribute(
      "aBand",
    ) as InstancedBufferAttribute;
    const linear = HullInstances.linear(colour);
    // The attribute holds 32-bit floats, so the colour is compared at that precision.
    const same =
      band.getX(index) === Math.fround(linear.r) &&
      band.getY(index) === Math.fround(linear.g) &&
      band.getZ(index) === Math.fround(linear.b);
    if (same) return;
    band.setXYZ(index, linear.r, linear.g, linear.b);
    band.needsUpdate = true;
  }

  /** Gives instance `index` its seed, from 0 up to 1, so no two hulls carry the same armour layout; uploads only a new seed. */
  static seed(mesh: InstancedMesh, index: number, seed: number): void {
    const attribute = mesh.geometry.getAttribute(
      "aSeed",
    ) as InstancedBufferAttribute;
    if (attribute.getX(index) === Math.fround(seed)) return;
    attribute.setX(index, seed);
    attribute.needsUpdate = true;
  }

  /** Sets how far instance `index`'s fittings have risen and how hard its engines burn, each 0 to 1; uploads only new values. */
  static live(
    mesh: InstancedMesh,
    index: number,
    grow: number,
    thrust: number,
  ): void {
    const attribute = mesh.geometry.getAttribute(
      "aLive",
    ) as InstancedBufferAttribute;
    const same =
      attribute.getX(index) === Math.fround(grow) &&
      attribute.getY(index) === Math.fround(thrust);
    if (same) return;
    attribute.setXY(index, grow, thrust);
    attribute.needsUpdate = true;
  }

  /** A hex colour in sRGB as the linear colour the shader paints with; three.js converts it as it reads it. */
  static linear(colour: number): Color {
    return new Color(colour);
  }
}
