import type { ShipDraw } from "@atlas/starmap";
import {
  AdditiveBlending,
  BufferGeometry,
  type Group,
  Line,
  LineBasicMaterial,
  type Sprite,
  Vector3,
} from "three";

import { Textures } from "./planets";
import { FORWARD } from "./ship-pose";

/** A ship's laser and the glow where it hits. */
export interface Laser {
  laser: Line;
  impact: Sprite;
}

/**
 * The laser a working ship fires from its nose to the rock it works, in the
 * working colour, with a glow where it hits. It pulses while it works, and
 * holds half lit under reduced motion.
 */
export class ShipLaser {
  /** A laser and its glow, hidden until the ship works. */
  static make(): Laser {
    const laser = new Line(
      new BufferGeometry().setFromPoints([new Vector3(), new Vector3()]),
      new LineBasicMaterial({
        transparent: true,
        opacity: 0.9,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    laser.frustumCulled = false;
    return { laser, impact: Textures.glow(0xffffff, 2.4, 0.9) };
  }

  /** Points `beam` from the nose of the ship drawn by `group` to the rock `ship` works, in `colour`, or hides it. */
  static aim(
    beam: Laser,
    group: Group,
    ship: ShipDraw,
    pulse: { time: number; phase: number; still: boolean; colour: number },
  ): void {
    const working = ship.laser !== null && ship.mode === "working";
    beam.laser.visible = beam.impact.visible = working;
    if (!ship.laser || !working) return;
    const nose = FORWARD.clone()
      .applyQuaternion(group.quaternion)
      .multiplyScalar(1.5 * group.scale.x)
      .add(group.position);
    const hit = new Vector3(...ship.laser);
    beam.laser.geometry.setFromPoints([nose, hit]);
    const { time, phase, still, colour } = pulse;
    const strength = still
      ? 0.5
      : 0.5 + 0.5 * Math.sin(time * 5 + phase) * Math.sin(time * 1.7);
    const material = beam.laser.material as LineBasicMaterial;
    material.color.setHex(colour);
    material.opacity = 0.6 + 0.35 * strength;
    beam.impact.material.color.setHex(colour);
    beam.impact.position.copy(hit);
    beam.impact.scale.setScalar(2 + strength);
  }
}
