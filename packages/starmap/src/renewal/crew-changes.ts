import type { AgentStatus, AtlasEvent, Dataset } from "@atlas/core";

import {
  type Fleet,
  FleetEvents,
  type Happening,
  type Ship,
  ShipPlaces,
} from "../fleet";

/** The statuses that hold a ship where it is, whatever its work: it waits on the reader or is stuck. */
const HOLDS_STILL: ReadonlySet<AgentStatus> = new Set([
  "waiting",
  "blocked",
  "error",
]);

/**
 * What a new reading does to the ships while the scene runs: each ship
 * takes the agent's work and status from the reading, and one whose first
 * task changed flies to the new rock, or home to its parking place when no
 * task is left. A ship that waits on the reader or is blocked holds where
 * it is, unless its rock has gone.
 */
export class CrewChanges {
  /**
   * Brings every ship in line with the reading at `now`. `onMap` names the
   * tasks the reading puts on the map; `events` are the reading's status
   * changes. A craft the reading does not list keeps its work, less any
   * task gone from the map. The galaxy must still hold any rock a ship is
   * leaving, so its trip starts where it is.
   */
  static apply(
    fleet: Fleet,
    dataset: Dataset,
    events: readonly AtlasEvent[],
    onMap: ReadonlySet<string>,
    now: number,
  ): Happening[] {
    const happened: Happening[] = [];
    const status = new Map(
      events.flatMap((e) =>
        e.type === "status-change" ? [[e.agentId, e] as const] : [],
      ),
    );
    const agents = new Map(dataset.agents.map((a) => [a.id, a]));
    for (const ship of fleet.ships.values()) {
      const agent = agents.get(ship.id);
      const work = (agent?.workingOn ?? ship.workingOn).filter((id) =>
        onMap.has(id),
      );
      const changed = work.join("+") !== ship.workingOn.join("+");
      if (changed) CrewChanges.reassign(fleet, ship, work);
      const event = status.get(ship.id);
      if (event) happened.push(...fleet.apply(event, now));
      else if (changed && !HOLDS_STILL.has(ship.status))
        happened.push(...FleetEvents.status(fleet, ship, ship.status, now));
      if (ship.target.kind === "task" && !onMap.has(ship.target.id))
        happened.push(CrewChanges.leave(fleet, ship, now));
    }
    return happened;
  }

  /** Gives a ship new work; its home moves to the planet of its first task that has one. */
  static reassign(fleet: Fleet, ship: Ship, workingOn: string[]): void {
    ship.workingOn = workingOn;
    const planet = workingOn
      .map((id) => fleet.galaxy.tasks.find((t) => t.id === id))
      .find((t) => t?.planetId)?.planetId;
    if (!planet || planet === ship.home) return;
    const others = [...fleet.ships.values()].filter((s) => s !== ship);
    ship.home = planet;
    ship.slot = ShipPlaces.freeSlot(others, planet);
  }

  /** Sends a ship away from a rock that has gone: to its next task when running, else home. */
  static leave(fleet: Fleet, ship: Ship, now: number): Happening {
    return fleet.send(
      ship,
      ShipPlaces.target(fleet.galaxy, ship.status, ship.workingOn, ship.home),
      now,
    );
  }
}
