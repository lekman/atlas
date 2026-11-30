import {
  AdditiveBlending,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Sprite,
  SpriteMaterial,
} from "three";

import { Textures } from "./planets";
import { RingTexture } from "./ring-texture";

/** The parts of a ship the renderer moves and lights each frame. */
export interface ShipParts {
  group: Group;
  band: MeshStandardMaterial;
  glow: Sprite;
  plume: Mesh;
  beacon: Sprite;
  ring: Sprite;
}

const shared = <T extends { userData: Record<string, unknown> }>(m: T) =>
  Object.assign(m, { userData: { shared: true } });
const HULL = shared(
  new MeshStandardMaterial({
    color: 0x9299a6,
    metalness: 0.55,
    roughness: 0.45,
  }),
);
const DARK = shared(
  new MeshStandardMaterial({
    color: 0x2d323b,
    metalness: 0.7,
    roughness: 0.5,
    flatShading: true,
  }),
);
const PLUME = 0x9fd8ff;

const part = (mesh: Mesh, z: number, x = 0): Mesh => {
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, 0, z);
  return mesh;
};

/**
 * The ship as the first sketch built it, nose along +z: a grey hull and
 * nose, a dark engine bell and two side pods, a band in its status colour,
 * an engine glow and a plume that burn with its thrust, a beacon above it,
 * and the ring that pulses while it needs the reader.
 */
export class ShipModel {
  /** A ship of the given size, its name on every part for picking. */
  static build(id: string, scale: number): ShipParts {
    const group = new Group();
    const band = new MeshStandardMaterial({
      emissiveIntensity: 0.3,
      roughness: 0.5,
    });
    group.add(
      part(new Mesh(new CylinderGeometry(0.24, 0.38, 2, 24), HULL), 0),
      part(new Mesh(new ConeGeometry(0.24, 0.55, 24), HULL), 1.27),
      part(new Mesh(new CylinderGeometry(0.28, 0.46, 0.4, 24), DARK), -1.18),
      part(new Mesh(new CylinderGeometry(0.325, 0.345, 0.16, 24), band), 0.25),
    );
    for (const x of [-0.5, 0.5]) {
      const pod = new Mesh(new BoxGeometry(0.2, 0.2, 0.95), DARK);
      pod.position.set(x, 0, -0.35);
      group.add(pod);
    }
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
    return { group, band, glow, plume, beacon, ring };
  }
}
