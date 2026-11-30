import type { Fleet, Ship } from "../fleet";
import { Travel } from "../travel";
import type { TaskPlace, Vector } from "../types";

/**
 * What keeps ships from jumping while a reading changes the scene: where
 * each ship was before the reading, a task's old place for a ship that
 * holds there after the task moved, and new trips that start where the
 * ship was.
 */
export class Steady {
  /** Where every ship is at `now`, by id. */
  static places(fleet: Fleet, now: number): Map<string, Vector | null> {
    return new Map(
      [...fleet.ships.keys()].map((id) => [id, fleet.position(id, now)]),
    );
  }

  /**
   * Keeps, for every ship aimed at a task whose place changes in `next`,
   * the place the task has now, so the ship stays there. A ship that may
   * leave is let go with `release` and flies to the new place.
   */
  static pin(fleet: Fleet, next: readonly TaskPlace[]): void {
    const places = new Map(next.map((t) => [t.id, t]));
    for (const ship of fleet.ships.values()) {
      const { kind, id, place } = ship.target;
      const was = fleet.galaxy.tasks.find((t) => t.id === id);
      const will = places.get(id);
      if (kind !== "task" || place || !was || !will) continue;
      if (was.planetId !== will.planetId || was.systemId !== will.systemId)
        ship.target = { kind, id, place: was };
    }
  }

  /** Lets a ship go from a task's old place, so its target is the task where it is now. */
  static release(ship: Ship): void {
    if (ship.target.place)
      ship.target = { kind: ship.target.kind, id: ship.target.id };
  }

  /** Starts a ship's new trip from `from`, where it was before the reading. */
  static replan(fleet: Fleet, ship: Ship, from: Vector): void {
    if (!ship.trip) return;
    const star =
      fleet.galaxy.systems.find((s) => s.id === ship.systemId)?.position ??
      null;
    ship.trip = {
      plan: Travel.plan(from, ship.trip.plan.to, star),
      startedAt: ship.trip.startedAt,
    };
  }
}
