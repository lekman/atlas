import type { ShipDraw, TaskDraw } from "@atlas/starmap";
import {
  Group,
  type Points,
  type ShaderMaterial,
  type Sprite,
  Vector3,
} from "three";

import { Textures } from "../planets";
import { FORWARD } from "../ship-pose";
import { BeamMesh } from "./beam-mesh";
import { Sparks } from "./sparks";

/** The beam's thickness as a share of its ship's scale. */
const THICKNESS = 0.2;

/** A ship's mining laser: the beam, the glow where it hits, and the sparks and ore that fly. */
export interface Laser {
  /** Holds all of it, in the world's space. */
  group: Group;
  beam: ReturnType<typeof BeamMesh.make>;
  impact: Sprite;
  sparks: Points;
}

/** The moment a laser is drawn at. */
export interface LaserMoment {
  time: number;
  /** Sets each ship's pulse apart from the others'. */
  phase: number;
  /** Reduced motion: the laser holds half lit, and nothing flies. */
  still: boolean;
  /** The working colour. */
  colour: number;
  /** The view's height in pixels, which sizes the sparks. */
  height: number;
}

/**
 * The laser a working ship mines its rock with, from its nose to the
 * rock's surface, in the working colour. Sparks burst where it hits, and
 * chips of the rock's own ore drift back along it to the ship.
 */
export class ShipLaser {
  /** A laser, hidden until the ship works. */
  static make(): Laser {
    const beam = BeamMesh.make();
    const impact = Textures.glow(0xffffff, 2.4, 0.9);
    const sparks = Sparks.make();
    const group = new Group().add(beam, impact, sparks);
    group.visible = false;
    return { group, beam, impact, sparks };
  }

  /** Points `laser` from the nose of the ship drawn by `body` to where it hits its rock, or hides it. */
  static aim(
    laser: Laser,
    body: Group,
    ship: ShipDraw,
    moment: LaserMoment,
  ): void {
    const working = ship.mode === "working" && ship.laser && ship.rock;
    laser.group.visible = Boolean(working);
    if (!ship.laser || !ship.rock || !working) return;
    const nose = FORWARD.clone()
      .applyQuaternion(body.quaternion)
      .multiplyScalar(1.5 * body.scale.x)
      .add(body.position);
    const hit = new Vector3(...ship.laser);
    const { time, phase, still, colour } = moment;
    const strength = still
      ? 0.5
      : 0.5 + 0.5 * Math.sin(time * 5 + phase) * Math.sin(time * 1.7);
    const { beam, impact, sparks } = laser;
    BeamMesh.place(beam, nose, hit, THICKNESS * body.scale.x);
    beam.material.uniforms.uTime!.value = still ? 0 : time;
    beam.material.uniforms.uPower!.value = 0.75 + 0.35 * strength;
    beam.material.uniforms.uColour!.value.setHex(colour);
    impact.material.color.setHex(colour);
    impact.position.copy(hit);
    impact.scale.setScalar(0.7 + 0.35 * strength);
    sparks.visible = !still;
    ShipLaser.fly(sparks, nose, hit, ship.rock.ore, moment);
  }

  /** Tells the sparks' shader where the laser runs and what it digs out. */
  private static fly(
    sparks: Points,
    nose: Vector3,
    hit: Vector3,
    ore: TaskDraw["ore"],
    { time, phase, colour, height }: LaserMoment,
  ): void {
    const { uniforms } = sparks.material as ShaderMaterial;
    uniforms.uHit!.value.copy(hit);
    uniforms.uNose!.value.copy(nose);
    uniforms.uLaser!.value.setHex(colour);
    uniforms.uOre!.value.setHex(ore.glint);
    uniforms.uTime!.value = time + phase;
    uniforms.uHeight!.value = height;
  }
}
