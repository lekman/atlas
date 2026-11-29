import type { Fleet, Ship } from "../fleet";
import { ShipPlaces } from "../fleet";
import { GalaxyLayout } from "../layout";
import type { Galaxy, Vector } from "../types";
import type { ShipDraw, TaskDraw } from "./types";

/**
 * The draw lists for one moment: every ship where the fleet puts it, with
 * its laser on the rock it works, and every task's rock. Under reduced
 * motion, planets hold still and ships sit at their targets.
 */
export class Draw {
  /** The time the layout uses: still under reduced motion. */
  static clock(now: number, reducedMotion: boolean): number {
    return reducedMotion ? 0 : now;
  }

  /** Every ship as the renderer draws it. */
  static ships(
    fleet: Fleet,
    galaxy: Galaxy,
    now: number,
    reducedMotion: boolean,
  ): ShipDraw[] {
    const at = Draw.clock(now, reducedMotion);
    return [...fleet.ships.values()].map((ship) => {
      const position = reducedMotion
        ? Draw.still(fleet, galaxy, ship, at)
        : (fleet.position(ship.id, now) ?? [0, 0, 0]);
      const task =
        ship.mode === "working" && ship.target.kind === "task"
          ? galaxy.tasks.find((t) => t.id === ship.target.id)
          : undefined;
      return {
        id: ship.id,
        name: ship.name,
        systemId: ShipPlaces.systemOf(fleet.ships, ship),
        position,
        mode: reducedMotion && ship.trip ? "parked" : ship.mode,
        status: ship.status,
        laser: task ? GalaxyLayout.taskAt(galaxy, task, at) : null,
      };
    });
  }

  /** Where a ship sits under reduced motion: at its target, or beside its parent for a craft with no work of its own. */
  static still(fleet: Fleet, galaxy: Galaxy, ship: Ship, at: number): Vector {
    const parent =
      ship.parent && !ship.workingOn.length
        ? fleet.ships.get(ship.parent)
        : undefined;
    if (parent) {
      const beside = Draw.still(fleet, galaxy, parent, at);
      return [beside[0] + 3, beside[1] + 1, beside[2] + 3];
    }
    return ShipPlaces.at(galaxy, ship.target, ship.systemId, ship.slot, at);
  }

  /** Every task's rock. */
  static tasks(
    galaxy: Galaxy,
    now: number,
    reducedMotion: boolean,
  ): TaskDraw[] {
    const at = Draw.clock(now, reducedMotion);
    return galaxy.tasks.map((task) => ({
      id: task.id,
      position: GalaxyLayout.taskAt(galaxy, task, at),
      size: task.size,
    }));
  }
}
