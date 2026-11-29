import type { AgentStatus } from "@atlas/core";
import type { ShipDraw } from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import {
  BufferGeometry,
  ConeGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from "three";

import { Colours } from "./colours";

interface ShipParts {
  hull: Mesh;
  ring: Mesh;
  laser: Line;
}

/** Statuses that need the reader, and so carry the pulsing ring. */
const RINGED: readonly AgentStatus[] = ["waiting", "blocked", "error"];

/**
 * The ships: a small hull in its status colour, a ring around it while it
 * needs the reader (pulsing, unless motion is reduced), and a laser to the
 * rock it works. Ships come and go as the frames name them.
 */
export class Ships {
  /** The group that holds every ship. */
  readonly group = new Group();
  private readonly parts = new Map<string, ShipParts>();
  private palette: StatusPalette | null = null;

  /** The status colours to paint with. */
  setPalette(palette: StatusPalette): void {
    this.palette = palette;
  }

  /** The hull meshes, for picking. */
  hulls(): Mesh[] {
    return [...this.parts.values()].map((p) => p.hull);
  }

  /** Brings the ships in line with a frame at `now` seconds. */
  update(
    ships: readonly ShipDraw[],
    now: number,
    reducedMotion: boolean,
  ): void {
    const seen = new Set<string>();
    for (const ship of ships) {
      seen.add(ship.id);
      const parts = this.parts.get(ship.id) ?? this.add(ship.id);
      const colour = Colours.parse(this.palette?.[ship.status] ?? "");
      (parts.hull.material as MeshStandardMaterial).color.setHex(colour);
      (parts.hull.material as MeshStandardMaterial).emissive.setHex(colour);
      parts.hull.position.set(...ship.position);
      parts.ring.visible = RINGED.includes(ship.status);
      parts.ring.position.copy(parts.hull.position);
      (parts.ring.material as MeshBasicMaterial).color.setHex(colour);
      parts.ring.scale.setScalar(
        reducedMotion ? 1.6 : 1.6 + 0.6 * (0.5 + 0.5 * Math.sin(now * 3)),
      );
      parts.laser.visible = ship.laser !== null && ship.mode === "working";
      if (ship.laser)
        parts.laser.geometry.setFromPoints([
          new Vector3(...ship.position),
          new Vector3(...ship.laser),
        ]);
    }
    for (const [id, parts] of this.parts)
      if (!seen.has(id)) {
        this.group.remove(parts.hull, parts.ring, parts.laser);
        this.parts.delete(id);
      }
  }

  private add(id: string): ShipParts {
    const hull = new Mesh(
      new ConeGeometry(0.7, 2.3, 8),
      new MeshStandardMaterial({ emissiveIntensity: 0.6 }),
    );
    hull.name = id;
    const ring = new Mesh(
      new TorusGeometry(2, 0.12, 6, 32),
      new MeshBasicMaterial({ transparent: true, opacity: 0.9 }),
    );
    ring.rotation.x = Math.PI / 2;
    const laser = new Line(
      new BufferGeometry(),
      new LineBasicMaterial({
        color: 0xffd28a,
        transparent: true,
        opacity: 0.85,
      }),
    );
    laser.frustumCulled = false;
    const parts = { hull, ring, laser };
    this.parts.set(id, parts);
    this.group.add(hull, ring, laser);
    return parts;
  }
}
