import type { ShipDraw, TaskDraw, Vector } from "@atlas/starmap";
import { Euler, Group, Matrix4, Quaternion, type Sprite, Vector3 } from "three";

import { Textures } from "./planets";
import { Seeded } from "./random";
import { RockField, type RockSlot, SHAPES } from "./rocks/rock-field";
import type { ShipView } from "./ship-size";

/** A pale warm marker glow: decoration, never a status hue. */
const MARKER = 0xffd2a0;

/** A rock draws in full detail within this many of its radii of the camera, and its glow comes up beyond it. */
const NEAR = 60;

/** A rock that appears grows in over this many seconds. */
const GROW = 0.8;

interface Rock {
  marker: Sprite;
  spin: [number, number, number];
  shape: number;
  seed: number;
  /** When it was first drawn, in seconds. */
  born: number;
}

/**
 * The rocks: one asteroid per task, and the loose ones ships mine. Each is
 * shaped and turned by its id, with its mineral showing in it, and glows
 * hot where a laser hits it. From afar a faint glow that breathes marks it.
 */
export class Rocks {
  /** The group that holds every rock. */
  readonly group = new Group();
  private readonly field = new RockField();
  private readonly rocks = new Map<string, Rock>();

  /** `view` picks each rock's level of detail; without one, every rock draws in full. */
  constructor(private readonly view?: ShipView) {
    this.group.add(this.field.group);
  }

  /** Brings the rocks in line with a frame at `time` seconds; `ships` heat the rocks they mine. */
  update(
    tasks: readonly TaskDraw[],
    time = 0,
    still = false,
    ships: readonly ShipDraw[] = [],
  ): void {
    const hits = new Map(
      ships.flatMap((s) =>
        s.rock && s.laser ? [[s.rock.id, s.laser] as const] : [],
      ),
    );
    const seen = new Set(tasks.map((t) => t.id));
    for (const [id, rock] of this.rocks)
      if (!seen.has(id)) {
        this.group.remove(rock.marker);
        rock.marker.material.dispose();
        this.rocks.delete(id);
      }
    const heat = still ? 0.6 : 0.8 + 0.2 * Math.sin(time * 5);
    this.field.draw(
      tasks.map((task) => {
        const rock = this.rocks.get(task.id) ?? this.add(task.id, time);
        const at = new Vector3(...task.position);
        const eye = this.view?.camera.position;
        const far = (eye?.distanceTo(at) ?? 0) / task.size;
        this.mark(rock, task, far, time, still);
        const grown = still ? 1 : Math.min(1, (time - rock.born) / GROW + 0.05);
        const turned = still ? 0 : time;
        return Rocks.slot(task, rock, turned, grown, far < NEAR, hits, heat);
      }),
    );
  }

  /** How many rocks each mesh draws. */
  counts(): Record<string, number> {
    return this.field.counts();
  }

  /** One rock as the field draws it. */
  private static slot(
    task: TaskDraw,
    rock: Rock,
    time: number,
    grown: number,
    near: boolean,
    hits: ReadonlyMap<string, Vector>,
    heat: number,
  ): RockSlot {
    const [x, y, z] = rock.spin;
    const turn = new Quaternion().setFromEuler(
      new Euler(x * time, y * time, z * time),
    );
    const at = new Vector3(...task.position);
    const laser = hits.get(task.id);
    // The way to the hot spot, turned back into the rock's own space.
    const hot = laser
      ? new Vector3(...laser)
          .sub(at)
          .normalize()
          .applyQuaternion(turn.clone().invert())
      : new Vector3();
    const size = task.size * grown;
    return {
      ...task.ore,
      shape: rock.shape,
      near,
      seed: rock.seed,
      matrix: new Matrix4().compose(at, turn, new Vector3(size, size, size)),
      hit: [hot.x, hot.y, hot.z, laser ? heat : 0],
    };
  }

  /** Places the rock's marker, which fades out as the camera comes near enough to see the rock. */
  private mark(
    { marker, spin }: Rock,
    task: TaskDraw,
    far: number,
    time: number,
    still: boolean,
  ): void {
    marker.position.set(...task.position);
    marker.scale.setScalar(task.size * 5);
    const breath = still
      ? 0.12
      : 0.1 + 0.05 * Math.sin(time * 0.6 + spin[0] * 50);
    const away = this.view ? Math.min(1, Math.max(0, far / NEAR - 0.4)) : 1;
    marker.material.opacity = breath * away;
  }

  private add(id: string, time: number): Rock {
    const random = new Seeded(Seeded.hash(id));
    const turn = () => random.between(-0.06, 0.06);
    const marker = Textures.glow(MARKER, 1, 0);
    const rock: Rock = {
      marker,
      spin: [turn(), turn(), turn()],
      shape: Math.floor(random.next() * SHAPES),
      seed: random.next(),
      born: time,
    };
    this.rocks.set(id, rock);
    this.group.add(marker);
    return rock;
  }
}
