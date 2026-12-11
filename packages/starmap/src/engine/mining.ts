import { type Fleet, type Ship, ShipPlaces } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Minerals } from "../looks";
import type { Galaxy, Vector } from "../types";
import { Vectors } from "../vectors";
import type { TaskDraw } from "./types";

/** The start of a loose rock's id; its ship's id follows. */
const LOOSE = "loose:";

/** A loose rock's radius, near the smallest a task's rock has. */
const LOOSE_SIZE = 1.6;

/** How far from its rock's centre the laser hits, as a share of the rock's radius. */
const SURFACE = 0.92;

/**
 * The rock each working ship mines. A ship at its task mines that task's
 * rock. One that works on no task the map knows mines a loose rock beside
 * it, with no name, so the map shows the work and makes no claim about
 * which task it is. A craft with no work of its own helps on its parent's
 * rock.
 */
export class Mining {
  /** The rock `ship` mines, or null when it does not work. `at` is the layout's time, and `where` places a ship. */
  static rock(
    fleet: Fleet,
    galaxy: Galaxy,
    ship: Ship,
    at: number,
    where: (ship: Ship) => Vector,
  ): TaskDraw | null {
    if (ship.mode !== "working") return null;
    const parent = ship.parent ? fleet.ships.get(ship.parent) : undefined;
    if (parent && !ship.workingOn.length)
      return Mining.rock(fleet, galaxy, parent, at, where);
    if (ship.target.kind !== "task") return Mining.beside(ship.id, where(ship));
    const task = galaxy.tasks.find((t) => t.id === ship.target.id);
    return (
      (task && {
        id: task.id,
        position: GalaxyLayout.taskAt(galaxy, task, at),
        size: task.size,
        ore: Minerals.look(task.id),
      }) ??
      null
    );
  }

  /** The loose rock beside a ship at `position`, which then stands off it as from a task's rock. */
  static beside(ship: string, position: Vector): TaskDraw {
    const id = `${LOOSE}${ship}`;
    return {
      id,
      position: Vectors.subtract(position, ShipPlaces.standOff(LOOSE_SIZE)),
      size: LOOSE_SIZE,
      ore: Minerals.look(id),
    };
  }

  /** Where a laser fired from `from` hits the rock: on its surface, on the near side. */
  static hit(rock: TaskDraw, from: Vector): Vector {
    const out = Vectors.subtract(from, rock.position);
    const distance = Vectors.length(out);
    if (distance < 1e-6) return rock.position;
    return Vectors.add(
      rock.position,
      Vectors.scale(out, (rock.size * SURFACE) / distance),
    );
  }

  /** The loose rocks the ships mine, each once. */
  static loose(ships: ReadonlyArray<{ rock: TaskDraw | null }>): TaskDraw[] {
    const rocks = ships.flatMap(({ rock }) =>
      rock?.id.startsWith(LOOSE) ? [[rock.id, rock] as const] : [],
    );
    return [...new Map(rocks).values()];
  }
}
