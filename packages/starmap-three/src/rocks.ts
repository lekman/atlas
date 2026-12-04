import type { TaskDraw } from "@atlas/starmap";
import { Group, Mesh, MeshStandardMaterial, type Sprite } from "three";

import { Textures } from "./planets";
import { Seeded } from "./random";
import { RockShape } from "./rock-shape";

/** The task rocks' shared stone. */
const STONE = new MeshStandardMaterial({
  color: 0x8a7b6a,
  roughness: 0.95,
  flatShading: true,
});
STONE.userData.shared = true;

/** A pale warm marker glow: decoration, never a status hue. */
const MARKER = 0xffd2a0;

interface Rock {
  mesh: Mesh;
  marker: Sprite;
  spin: [number, number, number];
}

/**
 * The task rocks, as the first sketch drew them: one lumpy rock per task,
 * shaped by its id, turning slowly, with a faint glow around it that
 * breathes, still under reduced motion.
 */
export class Rocks {
  /** The group that holds every rock. */
  readonly group = new Group();
  private readonly rocks = new Map<string, Rock>();

  /** Brings the rocks in line with a frame at `time` seconds. */
  update(tasks: readonly TaskDraw[], time = 0, still = false): void {
    const seen = new Set<string>();
    for (const task of tasks) {
      seen.add(task.id);
      const rock = this.rocks.get(task.id) ?? this.add(task);
      rock.mesh.position.set(...task.position);
      rock.mesh.scale.setScalar(task.size);
      if (!still)
        rock.mesh.rotation.set(
          rock.spin[0] * time,
          rock.spin[1] * time,
          rock.spin[2] * time,
        );
      rock.marker.position.set(...task.position);
      rock.marker.scale.setScalar(task.size * 5);
      rock.marker.material.opacity = still
        ? 0.12
        : 0.1 + 0.05 * Math.sin(time * 0.6 + rock.spin[0] * 50);
    }
    for (const [id, rock] of this.rocks)
      if (!seen.has(id)) {
        this.group.remove(rock.mesh, rock.marker);
        rock.mesh.geometry.dispose();
        rock.marker.material.dispose();
        this.rocks.delete(id);
      }
  }

  private add(task: TaskDraw): Rock {
    const random = new Seeded(
      [...task.id].reduce(
        (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619),
        2166136261,
      ),
    );
    const mesh = new Mesh(RockShape.geometry(random.between(0, 20), 2), STONE);
    mesh.name = task.id;
    const marker = Textures.glow(MARKER, 1, 0);
    const rock: Rock = {
      mesh,
      marker,
      spin: [
        random.between(-0.06, 0.06),
        random.between(-0.06, 0.06),
        random.between(-0.06, 0.06),
      ],
    };
    this.rocks.set(task.id, rock);
    this.group.add(mesh, marker);
    return rock;
  }
}
