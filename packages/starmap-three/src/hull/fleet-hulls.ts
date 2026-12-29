// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { ShipKind } from "@atlas/starmap";
import { Group, type InstancedMesh, type Matrix4 } from "three";
import { HullClasses } from "./hull-classes";
import type { HullLevel } from "./hull-detail";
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
  /** How far its close-up fittings have risen, 0 to 1; none without it. `FleetFittings` draws them. */
  grow?: number;
  /** How hard its engines burn, 0 to 1, which brightens its drives. */
  thrust?: number;
}

/** Room for this many hulls of one class and level before the mesh grows. */
const FIRST_ROOM = 8;

const keyOf = (slot: Pick<HullSlot, "kind" | "level">) =>
  `${slot.kind}:${slot.level}`;

/**
 * Every hull on the map, drawn as one instanced mesh for each class and
 * level, as Starfall's fleet renderer batches its ships (MIT, e01.ai). So
 * any number of ships costs at most nine draws. Each frame names the hulls
 * to draw. A mesh is made again with room for twice its hulls when it is
 * too small or four times too large, and a class and level that draws no
 * hull gives its grown mesh back. The meshes span the whole map, so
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
      HullInstances.live(mesh, index, 0, slot.thrust ?? 0);
      used.set(key, index + 1);
    }
    for (const [key, mesh] of this.meshes) {
      mesh.count = used.get(key) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      // A class and level with no hulls this frame gives back a mesh grown past its first size.
      if (!mesh.count && mesh.instanceMatrix.count > FIRST_ROOM) this.drop(key);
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
    const room = held?.instanceMatrix.count ?? 0;
    // A mesh is made again when it is too small, or four times larger than it needs.
    if (held && room >= need && room <= Math.max(FIRST_ROOM, need * 4))
      return held;
    const mesh = HullInstances.make(
      HullClasses.geometry(slot.kind, slot.level),
      HullMaterial.shared(),
      Math.max(FIRST_ROOM, need * 2),
      HullClasses.of(slot.kind).length / 2,
    );
    mesh.frustumCulled = false;
    this.drop(key);
    this.meshes.set(key, mesh);
    this.group.add(mesh);
    return mesh;
  }

  /** Takes the mesh for `key` away and frees its buffers. */
  private drop(key: string): void {
    const mesh = this.meshes.get(key);
    if (!mesh) return;
    this.group.remove(mesh);
    mesh.geometry.dispose();
    mesh.dispose();
    this.meshes.delete(key);
  }
}
