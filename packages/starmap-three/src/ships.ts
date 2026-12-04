import type { ShipDraw, ShipKind } from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";
import { Group, type Texture } from "three";

import { Colours } from "./colours";
import { HullMaterial } from "./hull/hull-material";
import { Disposal } from "./disposal";
import { HullClasses } from "./hull/hull-classes";
import { type ShipParts, ShipModel } from "./ship-model";
import { type Laser, ShipLaser } from "./ship-laser";
import { type ShipMotion, ShipPose } from "./ship-pose";
import { SHIP_SCALE, ShipSize, type ShipView } from "./ship-size";
import { ShipHulls } from "./ship-hulls";
import { SkyLight } from "./sky-light";

interface Craft extends Laser {
  parts: ShipParts;
  motion: ShipMotion;
  /** The class its hull was built for. */
  kind: ShipKind;
}

/**
 * The ships: a hull of its worker's class for each agent, posed every frame,
 * with a laser in the working colour from its nose to the rock it works
 * and a glow where the laser hits. Ships come and go as the frames name them.
 * Each ship grows with its distance from the camera once its true size
 * would draw under the floor in `ShipSize`. The hulls draw together in
 * `ShipHulls`, at a detail level set by each one's size on screen.
 */
export class Ships {
  /** The group that holds every ship. */
  readonly group = new Group();
  private readonly craft = new Map<string, Craft>();
  private palette: StatusPalette | null = null;
  private last: number | null = null;
  private sky: Texture | null = null;

  private readonly hullDraw: ShipHulls;

  /** `view` sizes ships for the screen; without one they keep their true scale. */
  constructor(private readonly view?: ShipView) {
    this.hullDraw = new ShipHulls(view);
    this.group.add(this.hullDraw.fleet.group);
  }

  /** The status colours to paint with. */
  setPalette(palette: StatusPalette): void {
    this.palette = palette;
  }

  /**
   * Lights the ships from the sky's environment map, and every ship that
   * comes later. It binds the map again on every frame, because the ships'
   * materials are shared by every scene on the page: another scene may have
   * bound its own sky, or a sky it has since thrown away. A material that
   * already holds this map is passed over.
   */
  light(environment: Texture | null): void {
    this.sky = environment;
    SkyLight.light(this.group, environment);
  }

  /** Takes this scene's sky off the ships' materials, the shared hull included, as the scene goes. */
  release(): void {
    SkyLight.release(this.group, this.sky, [HullMaterial.shared()]);
    this.sky = null;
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
      // A ship whose kind changed, as when the carrier list changes, gets the new class's hull.
      if (this.craft.get(ship.id)?.kind !== ship.kind) this.remove(ship.id);
      const craft = this.craft.get(ship.id) ?? this.add(ship.id, ship.kind);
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
      group.scale.setScalar(
        ShipSize.seen(group.position, this.view, HullClasses.factor(ship.kind)),
      );
      ShipLaser.aim(craft, group, ship, {
        time,
        still,
        phase: craft.motion.phase,
        colour: Colours.parse(this.palette?.running ?? ""),
      });
    }
    for (const id of this.craft.keys()) if (!seen.has(id)) this.remove(id);
    this.hullDraw.draw([...this.craft.values()].map((c) => c.parts));
  }

  /** How many hulls drew last frame for each class and detail level, as `kind:level`. */
  hullCounts(): Record<string, number> {
    return this.hullDraw.counts();
  }

  private remove(id: string): void {
    const craft = this.craft.get(id);
    if (!craft) return;
    this.group.remove(craft.parts.group, craft.laser, craft.impact);
    for (const part of [craft.parts.group, craft.laser, craft.impact])
      Disposal.free(part);
    this.craft.delete(id);
  }

  private add(id: string, kind: ShipKind): Craft {
    const parts = ShipModel.build(id, SHIP_SCALE, kind);
    SkyLight.light(parts.group, this.sky);
    const { laser, impact } = ShipLaser.make();
    const craft = {
      parts,
      laser,
      impact,
      kind,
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
