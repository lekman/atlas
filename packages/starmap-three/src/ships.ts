import type { ShipDraw } from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import {
  AdditiveBlending,
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  type Sprite,
  Vector3,
} from "three";

import { Colours } from "./colours";
import { Disposal } from "./disposal";
import { Textures } from "./planets";
import { type ShipParts, ShipModel } from "./ship-model";
import { FORWARD, type ShipMotion, ShipPose } from "./ship-pose";
import { SHIP_SCALE, ShipSize, type ShipView } from "./ship-size";

interface Craft {
  parts: ShipParts;
  motion: ShipMotion;
  laser: Line;
  impact: Sprite;
}

/**
 * The ships: the first sketch's model for each agent, posed every frame,
 * with a laser in the working colour from its nose to the rock it works
 * and a glow where the laser hits. Ships come and go as the frames name them.
 * Each ship grows with its distance from the camera once its true size
 * would draw under the floor in `ShipSize`.
 */
export class Ships {
  /** The group that holds every ship. */
  readonly group = new Group();
  private readonly craft = new Map<string, Craft>();
  private palette: StatusPalette | null = null;
  private last: number | null = null;

  /** `view` sizes ships for the screen; without one they keep their true scale. */
  constructor(private readonly view?: ShipView) {}

  /** The status colours to paint with. */
  setPalette(palette: StatusPalette): void {
    this.palette = palette;
  }

  /** The ships' groups, for picking. */
  hulls(): Group[] {
    return [...this.craft.values()].map((c) => c.parts.group);
  }

  /** Brings the ships in line with a frame at `time` seconds. */
  update(ships: readonly ShipDraw[], time: number, still: boolean): void {
    const dt =
      this.last === null ? 0 : Math.min(0.1, Math.max(0, time - this.last));
    this.last = time;
    const seen = new Set<string>();
    for (const ship of ships) {
      seen.add(ship.id);
      const craft = this.craft.get(ship.id) ?? this.add(ship.id);
      ShipPose.apply(
        craft.parts,
        ship,
        craft.motion,
        dt,
        time,
        still,
        this.palette,
      );
      const { group } = craft.parts;
      group.scale.setScalar(ShipSize.seen(group.position, this.view));
      this.aim(craft, ship, time, still);
    }
    for (const [id, craft] of this.craft)
      if (!seen.has(id)) {
        this.group.remove(craft.parts.group, craft.laser, craft.impact);
        for (const part of [craft.parts.group, craft.laser, craft.impact])
          Disposal.free(part);
        this.craft.delete(id);
      }
  }

  /** The laser from the ship's nose to the rock it works, in the working colour. */
  private aim(
    craft: Craft,
    ship: ShipDraw,
    time: number,
    still: boolean,
  ): void {
    const working = ship.laser !== null && ship.mode === "working";
    craft.laser.visible = craft.impact.visible = working;
    if (!ship.laser || !working) return;
    const { group } = craft.parts;
    const nose = FORWARD.clone()
      .applyQuaternion(group.quaternion)
      .multiplyScalar(1.5 * group.scale.x)
      .add(group.position);
    const hit = new Vector3(...ship.laser);
    craft.laser.geometry.setFromPoints([nose, hit]);
    const colour = Colours.parse(this.palette?.running ?? "");
    const pulse = still
      ? 0.5
      : 0.5 +
        0.5 * Math.sin(time * 5 + craft.motion.phase) * Math.sin(time * 1.7);
    (craft.laser.material as LineBasicMaterial).color.setHex(colour);
    (craft.laser.material as LineBasicMaterial).opacity = 0.6 + 0.35 * pulse;
    craft.impact.material.color.setHex(colour);
    craft.impact.position.copy(hit);
    craft.impact.scale.setScalar(2 + pulse);
  }

  private add(id: string): Craft {
    const parts = ShipModel.build(id, SHIP_SCALE);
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
    const impact = Textures.glow(0xffffff, 2.4, 0.9);
    const craft = {
      parts,
      laser,
      impact,
      motion: {
        thrust: 0,
        phase: (id.length * 1.7) % (Math.PI * 2),
        fresh: true,
      },
    };
    this.craft.set(id, craft);
    this.group.add(parts.group, laser, impact);
    return craft;
  }
}
