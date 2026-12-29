import type { ShipKind } from "@atlas/starmap";
import { type BufferGeometry, Group, type InstancedMesh } from "three";

import type { HullSlot } from "../fleet-hulls";
import { HullClasses } from "../hull-classes";
import { HullInstances } from "../hull-instances";
import { HullMaterial } from "../hull-material";
import { HullFittings } from "./hull-fittings";

/** The classes, in the order their counts are kept. */
const KINDS: readonly ShipKind[] = ["script", "agent", "commander"];

/** Room for this many close-up hulls of one class before the mesh grows. */
const FIRST_ROOM = 2;

/**
 * The close-up fittings of every hull near the camera, drawn as one
 * instanced mesh for each class over the hull `FleetHulls` draws, in the
 * same material. So the closest level costs three more draws at most. A
 * class's fittings are built the first time one of its hulls comes close,
 * and kept until the scene goes; each frame only writes the instances.
 */
export class FleetFittings {
  /** The group that holds the meshes. */
  readonly group = new Group();
  private readonly meshes = new Map<ShipKind, InstancedMesh>();
  private readonly need = [0, 0, 0];
  private readonly used = [0, 0, 0];

  /** Draws the fittings of every slot whose `grow` is above 0, and no others. */
  draw(slots: readonly HullSlot[]): void {
    this.need.fill(0);
    this.used.fill(0);
    for (const slot of slots) {
      const k = KINDS.indexOf(slot.kind);
      if ((slot.grow ?? 0) > 0) this.need[k] = (this.need[k] ?? 0) + 1;
    }
    for (const slot of slots) {
      const grow = slot.grow ?? 0;
      if (grow <= 0) continue;
      const k = KINDS.indexOf(slot.kind);
      const index = this.used[k] ?? 0;
      const mesh = this.room(slot.kind, this.need[k] ?? 1);
      mesh.setMatrixAt(index, slot.matrix);
      HullInstances.paint(mesh, index, slot.band);
      HullInstances.seed(mesh, index, slot.seed);
      HullInstances.live(mesh, index, grow, slot.thrust ?? 0);
      this.used[k] = index + 1;
    }
    for (const [kind, mesh] of this.meshes) {
      mesh.count = this.used[KINDS.indexOf(kind)] ?? 0;
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** How many hulls drew their fittings last frame, by class. */
  counts(): Record<string, number> {
    return Object.fromEntries(
      [...this.meshes].map(([kind, mesh]) => [kind, mesh.count]),
    );
  }

  /** The mesh for a class, with room for `need` hulls. */
  private room(kind: ShipKind, need: number): InstancedMesh {
    const held = this.meshes.get(kind);
    if (held && held.instanceMatrix.count >= need) return held;
    let geometry: BufferGeometry;
    if (held) {
      // The fittings are kept; their buffers go, so the old per-ship attributes are freed with them.
      geometry = held.geometry;
      geometry.dispose();
      this.group.remove(held);
      held.dispose();
    } else geometry = HullFittings.geometry(kind);
    const mesh = HullInstances.make(
      geometry,
      HullMaterial.shared(),
      Math.max(FIRST_ROOM, need * 2),
      HullClasses.of(kind).length / 2,
    );
    mesh.frustumCulled = false;
    this.meshes.set(kind, mesh);
    this.group.add(mesh);
    return mesh;
  }
}
