// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/suspicious/useIterableCallbackReturn: baseline in architecture.json
import type { OreForm } from "@atlas/starmap";
import {
  type BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type Matrix4,
} from "three";

import { RockGeometry } from "./rock-geometry";
import { RockMaterial } from "./rock-material";

/** The shapes each form of ore comes in, and how finely a rock is split near and far. */
export const SHAPES = 4;
const SPLIT = { near: 14, far: 4 } as const;

/** The per-rock attributes the shader reads, and how many numbers each holds. */
const ATTRIBUTES = { aMineral: 3, aGlint: 3, aRock: 3, aHit: 4 } as const;

/** One rock to draw. */
export interface RockSlot {
  form: OreForm;
  /** Which of the form's shapes it takes. */
  shape: number;
  near: boolean;
  matrix: Matrix4;
  seed: number;
  colour: number;
  glint: number;
  /** The way to the spot a laser heats, in the rock's own space, and how hot it is. */
  hit: readonly [number, number, number, number];
}

/**
 * Draws every rock in a few calls: rocks of one shape and level of detail
 * are instances of one mesh, which is made when the first such rock comes
 * and made again, twice as large, when it is full.
 */
export class RockField {
  /** The group that holds the meshes. */
  readonly group = new Group();
  private readonly meshes = new Map<string, InstancedMesh>();

  /** Draws these rocks, and no others. */
  draw(slots: readonly RockSlot[]): void {
    const lots = new Map<string, RockSlot[]>();
    for (const slot of slots) {
      const key = `${slot.form}:${slot.shape}:${slot.near ? "near" : "far"}`;
      const lot = lots.get(key);
      if (lot) lot.push(slot);
      else lots.set(key, [slot]);
    }
    for (const [key, mesh] of this.meshes) if (!lots.has(key)) mesh.count = 0;
    for (const [key, lot] of lots) {
      const mesh = this.mesh(key, lot);
      mesh.count = lot.length;
      lot.forEach((slot, i) => RockField.write(mesh, i, slot));
      mesh.instanceMatrix.needsUpdate = true;
      for (const name of Object.keys(ATTRIBUTES))
        mesh.geometry.getAttribute(name).needsUpdate = true;
    }
  }

  /** How many rocks each mesh draws, by `form:shape:level`. */
  counts(): Record<string, number> {
    return Object.fromEntries(
      [...this.meshes].map(([key, mesh]) => [key, mesh.count]),
    );
  }

  /** The mesh for a lot, with room for all of it. */
  private mesh(key: string, lot: readonly RockSlot[]): InstancedMesh {
    const was = this.meshes.get(key);
    if (was && was.instanceMatrix.count >= lot.length) return was;
    const { form, shape, near } = lot[0]!;
    const seed = shape * 3.7 + (form === "metal" ? 1.3 : 2.1);
    const geometry =
      was?.geometry ??
      RockGeometry.build(form, seed, near ? SPLIT.near : SPLIT.far);
    if (was) {
      this.group.remove(was);
      was.dispose();
    }
    const room = Math.max(16, lot.length * 2);
    const mesh = RockField.make(geometry, room);
    this.meshes.set(key, mesh);
    this.group.add(mesh);
    return mesh;
  }

  /** An instanced mesh with room for `count` rocks. */
  private static make(geometry: BufferGeometry, count: number): InstancedMesh {
    for (const [name, size] of Object.entries(ATTRIBUTES))
      geometry.setAttribute(
        name,
        new InstancedBufferAttribute(
          new Float32Array(count * size),
          size,
        ).setUsage(DynamicDrawUsage),
      );
    const mesh = new InstancedMesh(geometry, RockMaterial.shared(), count);
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Writes one rock into its mesh. */
  private static write(mesh: InstancedMesh, i: number, slot: RockSlot): void {
    const colour = new Color(slot.colour);
    const glint = new Color(slot.glint);
    const crystal = slot.form === "crystal" ? 1 : 0;
    const values = {
      aMineral: colour.toArray(),
      aGlint: glint.toArray(),
      aRock: [slot.seed, 1, crystal],
      aHit: slot.hit,
    };
    mesh.setMatrixAt(i, slot.matrix);
    for (const [name, value] of Object.entries(values))
      (mesh.geometry.getAttribute(name) as InstancedBufferAttribute).set(
        value,
        i * value.length,
      );
  }
}
