// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import type { ShipKind } from "@atlas/starmap";
import {
  AdditiveBlending,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Sprite,
  SpriteMaterial,
} from "three";

import { ENGINE_GLOW } from "./hull/engine-glow";
import { ShipHull } from "./hull/ship-hull";
import { Textures } from "./planets";
import { RingTexture } from "./ring-texture";

/** How solid a ship's plume is from afar; `ShipPose` thins it close up. */
export const PLUME_OPACITY = 0.75;

/** The parts of a ship the renderer moves and lights each frame. */
export interface ShipParts {
  group: Group;
  /** The hull as the group holds it: unseen, and where `FleetHulls` draws it. */
  hull: Mesh;
  /** The hull class this ship flies. */
  kind: ShipKind;
  /** The ship's seed for its armour layout and lit windows. */
  seed: number;
  /** The band's colour this frame, sRGB hex, set from the ship's status. */
  band: number;
  /** How hard its engines burn this frame, 0 to 1, smoothed. */
  thrust: number;
  /** How far its close-up fittings have risen, 0 to 1, as `ShipHulls` last drew it. */
  close: number;
  glow: Sprite;
  plume: Mesh<ConeGeometry, MeshBasicMaterial>;
  beacon: Sprite;
  ring: Sprite;
}

/**
 * A ship, nose along +z: the hull its kind of worker flies (see
 * `HullClasses`, drawn by `FleetHulls`), with a band in its status colour, an engine glow and a
 * plume that burn white with its thrust, a beacon above it, and the ring
 * that pulses while it needs the reader.
 */
export class ShipModel {
  /** A ship of the given size and kind, its id the name of every part. */
  static build(id: string, scale: number, kind: ShipKind = "agent"): ShipParts {
    const group = new Group();
    const { hull, aft, seed } = ShipHull.make(id, kind);
    group.add(hull);
    const glow = Textures.glow(ENGINE_GLOW, 1.6, 0);
    glow.position.z = aft - 0.05;
    const shape = new ConeGeometry(0.3, 1, 14, 1, true);
    shape.translate(0, 0.5, 0);
    const plume = new Mesh(
      shape,
      new MeshBasicMaterial({
        color: ENGINE_GLOW,
        transparent: true,
        opacity: PLUME_OPACITY,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    plume.rotation.x = -Math.PI / 2;
    plume.position.z = aft + 0.05;
    const beacon = Textures.glow(0xffffff, 3.2, 0);
    beacon.position.y = 0.7;
    const ring = new Sprite(
      new SpriteMaterial({
        map: RingTexture.texture,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    group.add(glow, plume, beacon, ring);
    group.traverse((o) => void (o.name = id));
    group.scale.setScalar(scale);
    return {
      group,
      hull,
      kind,
      seed,
      band: 0,
      thrust: 0,
      close: 0,
      glow,
      plume,
      beacon,
      ring,
    };
  }
}
