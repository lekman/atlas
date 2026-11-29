import type { AgentStatus } from "@atlas/core";
import type { ShipDraw } from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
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
import { Disposal } from "./disposal";

/** Grey metal, as in the first sketch; the status colour is on the band. */
const HULL = new MeshStandardMaterial({
  color: 0x9299a6,
  metalness: 0.15,
  roughness: 0.6,
});
HULL.userData.shared = true;

interface ShipParts {
  hull: Group;
  band: Mesh;
  ring: Mesh;
  laser: Line;
}

/** Statuses that need the reader, and so carry the pulsing ring. */
const RINGED: readonly AgentStatus[] = ["waiting", "blocked", "error"];

/**
 * The ships: a grey hull with a band in its status colour, a ring around it while it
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

  /** The hulls, for picking. */
  hulls(): Group[] {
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
      const band = parts.band.material as MeshStandardMaterial;
      band.color.setHex(colour);
      band.emissive.setHex(colour);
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
        for (const part of [parts.hull, parts.ring, parts.laser])
          Disposal.free(part);
        this.parts.delete(id);
      }
  }

  private add(id: string): ShipParts {
    const hull = new Group();
    hull.name = id;
    const body = new Mesh(new CylinderGeometry(0.24, 0.38, 2, 16), HULL);
    const nose = new Mesh(new ConeGeometry(0.24, 0.55, 16), HULL);
    nose.position.y = 1.27;
    const band = new Mesh(
      new CylinderGeometry(0.33, 0.35, 0.16, 16),
      new MeshStandardMaterial({ emissiveIntensity: 0.35, roughness: 0.5 }),
    );
    for (const part of [body, nose, band]) part.name = id;
    hull.add(body, nose, band);
    hull.rotation.z = -Math.PI / 2;
    hull.scale.setScalar(1.4);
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
    const parts = { hull, band, ring, laser };
    this.parts.set(id, parts);
    this.group.add(hull, ring, laser);
    return parts;
  }
}
