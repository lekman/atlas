import type { TaskDraw } from "../engine/types";
import { GalaxyLayout } from "../layout";
import { Minerals } from "../looks";
import type { Galaxy, TaskPlace } from "../types";

/** How long a new rock takes to grow in, and a finished one to break up, in seconds at pace 1. */
export const ROCK_TIMES = { grow: 1, fade: 2 } as const;

/** No rock is drawn smaller than this share of its size, so the renderer never scales to zero. */
const SMALLEST = 0.01;

/** Eases 0 to 1 in and out, held at the ends. */
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/**
 * The rocks that come and go while the scene runs. A task new to a reading
 * grows in at its place; one the reading no longer holds leaves the galaxy
 * at once, so no ship heads for it, and breaks up where it was. Under
 * reduced motion a new rock shows at its full size and a finished one is
 * simply gone.
 */
export class RockLife {
  private readonly born = new Map<string, number>();
  private leaving: Array<{ place: TaskPlace; at: number }> = [];

  /**
   * Puts the reading's tasks into the galaxy beside the ones it no longer
   * holds, which stay until `depart` so a ship can still leave from them.
   * A task new to the galaxy, or moved to another planet, grows from `now`.
   */
  arrive(galaxy: Galaxy, next: readonly TaskPlace[], now: number): void {
    const was = new Map(galaxy.tasks.map((t) => [t.id, t]));
    const ids = new Set(next.map((t) => t.id));
    for (const task of next) {
      const before = was.get(task.id);
      if (
        !before ||
        before.planetId !== task.planetId ||
        before.systemId !== task.systemId
      )
        this.born.set(task.id, now);
    }
    this.leaving = this.leaving.filter((l) => !ids.has(l.place.id));
    galaxy.tasks = [...next, ...galaxy.tasks.filter((t) => !ids.has(t.id))];
  }

  /** Takes every task not in `ids` out of the galaxy; each breaks up from `now`. */
  depart(galaxy: Galaxy, ids: ReadonlySet<string>, now: number): void {
    for (const task of galaxy.tasks)
      if (!ids.has(task.id)) {
        this.leaving.push({ place: task, at: now });
        this.born.delete(task.id);
      }
    galaxy.tasks = galaxy.tasks.filter((t) => ids.has(t.id));
  }

  /** The rocks still breaking up at `now`; none under reduced motion. */
  breaking(now: number, reducedMotion: boolean): TaskPlace[] {
    this.leaving = this.leaving.filter(
      (l) => !reducedMotion && now - l.at < ROCK_TIMES.fade,
    );
    return this.leaving.map((l) => l.place);
  }

  /** How big a rock is drawn at `now`, as a share of its size: growing, whole, or breaking up. */
  scale(id: string, now: number, reducedMotion: boolean): number {
    if (reducedMotion) return 1;
    const gone = this.leaving.find((l) => l.place.id === id);
    if (gone)
      return Math.max(SMALLEST, 1 - smooth((now - gone.at) / ROCK_TIMES.fade));
    const born = this.born.get(id);
    if (born === undefined) return 1;
    return Math.max(SMALLEST, smooth((now - born) / ROCK_TIMES.grow));
  }

  /** Every rock to draw at `now`: the galaxy's tasks and those breaking up, each at its size. */
  draw(galaxy: Galaxy, now: number, reducedMotion: boolean): TaskDraw[] {
    const at = reducedMotion ? 0 : now;
    for (const [id, born] of this.born)
      if (now - born >= ROCK_TIMES.grow) this.born.delete(id);
    return [...galaxy.tasks, ...this.breaking(now, reducedMotion)].map(
      (task) => ({
        id: task.id,
        position: GalaxyLayout.taskAt(galaxy, task, at),
        size: task.size * this.scale(task.id, now, reducedMotion),
        ore: Minerals.look(task.id),
      }),
    );
  }
}
