import type { ShipKind } from "@atlas/starmap";
import { Group, type InstancedMesh, type Matrix4 } from "three";

import type { HullLevel } from "./hull-detail";
import { HullClasses } from "./hull-classes";
import { HullInstances } from "./hull-instances";
import { HullMaterial } from "./hull-material";

/** One hull to draw this frame: its class and level, where it is, its band colour (sRGB hex) and its seed. */
export interface HullSlot {
  kind: ShipKind;
  level: HullLevel;
  /** The hull's transform from metres into the ships' group. */
  matrix: Matrix4;
  band: number;
  seed: number;
}

/** Room for this many hulls of one class and level before the mesh grows. */
const FIRST_ROOM = 8;

const keyOf = (slot: Pick<HullSlot, "kind" | "level">) =>
  `${slot.kind}:${slot.level}`;

/**
 * Every hull on the map, drawn as one instanced mesh for each class and
 * level, as Starfall's fleet renderer batches its ships (MIT, e01.ai). So
 * any number of ships costs at most nine draws. Each frame names the hulls
 * to draw; a mesh is made again, twice as large, when its class and level
 * have more ships than it has room for. The meshes span the whole map, so
 * three.js does not cull them; the caller leaves out hulls out of view.
 */
export class FleetHulls {
  /** The group that holds the meshes. */
  readonly group = new Group();
  private readonly meshes = new Map<string, InstancedMesh>();

  /** Draws `slots` this frame, and nothing else. */
  draw(slots: readonly HullSlot[]): void {
    const counts = new Map<string, number>();
    for (const slot of slots)
      counts.set(keyOf(slot), (counts.get(keyOf(slot)) ?? 0) + 1);
    const used = new Map<string, number>();
    for (const slot of slots) {
      const key = keyOf(slot);
      const index = used.get(key) ?? 0;
      const mesh = this.room(slot, counts.get(key)!);
      mesh.setMatrixAt(index, slot.matrix);
      HullInstances.paint(mesh, index, slot.band);
      HullInstances.seed(mesh, index, slot.seed);
      used.set(key, index + 1);
    }
    for (const [key, mesh] of this.meshes) {
      mesh.count = used.get(key) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** The meshes, by class and level, such as `agent:0`. */
  get all(): ReadonlyMap<string, InstancedMesh> {
    return this.meshes;
  }

  /** The mesh for a class and level, with room for `need` hulls. */
  private room(slot: Pick<HullSlot, "kind" | "level">, need: number) {
    const key = keyOf(slot);
    const held = this.meshes.get(key);
    if (held && held.instanceMatrix.count >= need) return held;
    const mesh = HullInstances.make(
      HullClasses.geometry(slot.kind, slot.level),
      HullMaterial.shared(),
      Math.max(FIRST_ROOM, need * 2),
      HullClasses.of(slot.kind).length / 2,
    );
    mesh.frustumCulled = false;
    if (held) {
      this.group.remove(held);
      held.geometry.dispose();
      held.dispose();
    }
    this.meshes.set(key, mesh);
    this.group.add(mesh);
    return mesh;
  }
}
