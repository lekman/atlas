import type { TaskDraw } from "@atlas/starmap";
import { Group, IcosahedronGeometry, Mesh, MeshStandardMaterial } from "three";

import { Colours } from "./colours";

/** The task rocks: one small faceted rock per task, at the place the frame gives it. */
export class Rocks {
  /** The group that holds every rock. */
  readonly group = new Group();
  private readonly rocks = new Map<string, Mesh>();
  private readonly material = new MeshStandardMaterial({
    color: Colours.ROCK,
    flatShading: true,
  });

  /** Brings the rocks in line with a frame. */
  update(tasks: readonly TaskDraw[]): void {
    const seen = new Set<string>();
    for (const task of tasks) {
      seen.add(task.id);
      let rock = this.rocks.get(task.id);
      if (!rock) {
        rock = new Mesh(new IcosahedronGeometry(task.size, 0), this.material);
        rock.name = task.id;
        this.rocks.set(task.id, rock);
        this.group.add(rock);
      }
      rock.position.set(...task.position);
    }
    for (const [id, rock] of this.rocks)
      if (!seen.has(id)) {
        this.group.remove(rock);
        rock.geometry.dispose();
        this.rocks.delete(id);
      }
  }
}
