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

import { HullInstances } from "./hull/hull-instances";
import { HullMaterial } from "./hull/hull-material";
import { SKETCH_METRES, SKETCH_RADIUS, SketchHull } from "./hull/sketch-hull";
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

const PLUME = 0x9fd8ff;

/**
 * The ship as the first sketch built it, nose along +z: a hull and nose, an
 * engine bell and two side pods in the hull material, a band in its status colour,
 * an engine glow and a plume that burn with its thrust, a beacon above it,
 * and the ring that pulses while it needs the reader.
 */
export class ShipModel {
  /** A ship of the given size, its name on every part for picking. */
  static build(id: string, scale: number): ShipParts {
    const group = new Group();
    const hull = HullInstances.make(
      SketchHull.geometry(),
      HullMaterial.shared(),
      1,
      SKETCH_RADIUS,
    );
    hull.scale.setScalar(1 / SKETCH_METRES);
    HullInstances.seed(hull, 0, (id.length * 0.618_034) % 1);
    group.add(hull);
    const glow = Textures.glow(PLUME, 1.6, 0);
    glow.position.z = -1.45;
    const shape = new ConeGeometry(0.3, 1, 14, 1, true);
    shape.translate(0, 0.5, 0);
    const plume = new Mesh(
      shape,
      new MeshBasicMaterial({
        color: PLUME,
        transparent: true,
        opacity: 0.75,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    plume.rotation.x = -Math.PI / 2;
    plume.position.z = -1.35;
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
