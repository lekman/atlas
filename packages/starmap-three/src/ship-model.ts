import type { ShipKind } from "@atlas/starmap";
import {
  AdditiveBlending,
  ConeGeometry,
  DoubleSide,
  Group,
  type InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Sprite,
  SpriteMaterial,
} from "three";

import { ENGINE_GLOW } from "./hull/engine-glow";
import { ShipHull } from "./hull/ship-hull";
import { Textures } from "./planets";
import { RingTexture } from "./ring-texture";

/** The parts of a ship the renderer moves and lights each frame. */
export interface ShipParts {
  group: Group;
  /** The hull, one instance, its band painted in the status colour. */
  hull: InstancedMesh;
  glow: Sprite;
  plume: Mesh;
  beacon: Sprite;
  ring: Sprite;
}

/**
 * A ship, nose along +z: the hull its kind of worker flies (see
 * `HullClasses`), with a band in its status colour, an engine glow and a
 * plume that burn white with its thrust, a beacon above it, and the ring
 * that pulses while it needs the reader.
 */
export class ShipModel {
  /** A ship of the given size and kind, its name on every part for picking. */
  static build(id: string, scale: number, kind: ShipKind = "agent"): ShipParts {
    const group = new Group();
    const { hull, aft } = ShipHull.make(id, kind);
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
        opacity: 0.75,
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
    return { group, hull, glow, plume, beacon, ring };
  }
}
