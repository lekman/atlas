import type { Fleet } from "../fleet";
import { ShipPlaces } from "../fleet";
import { GalaxyLayout } from "../layout";
import type { Galaxy } from "../types";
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
        ? ShipPlaces.at(galaxy, ship.target, ship.systemId, ship.slot, at)
        : (fleet.position(ship.id, now) ?? [0, 0, 0]);
      const task =
        ship.mode === "working" && ship.target.kind === "task"
          ? galaxy.tasks.find((t) => t.id === ship.target.id)
          : undefined;
      return {
        id: ship.id,
        name: ship.name,
        systemId: ship.systemId,
        position,
        mode: reducedMotion && ship.trip ? "parked" : ship.mode,
        status: ship.status,
        laser: task ? GalaxyLayout.taskAt(galaxy, task, at) : null,
      };
    });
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
