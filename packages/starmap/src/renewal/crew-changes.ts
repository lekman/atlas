import type { Agent, AgentStatus, AtlasEvent, Dataset } from "@atlas/core";

import {
  type Fleet,
  FleetEvents,
  type Happening,
  type Ship,
  ShipPlaces,
} from "../fleet";
import { Travel } from "../travel";
import type { Vector } from "../types";
import { Vectors } from "../vectors";

/** The statuses that hold a ship where it is, whatever its work: it waits on the reader or is stuck. */
const HOLDS_STILL: ReadonlySet<AgentStatus> = new Set([
  "waiting",
  "blocked",
  "error",
]);

/** A ship this much from where it was has moved; any closer is rounding. */
const STILL = 0.01;

/** A status-change event. */
type StatusEvent = Extract<AtlasEvent, { type: "status-change" }>;

/**
 * What a new reading does to the ships while the scene runs: each ship
 * takes the agent's work and status from the reading, and one whose first
 * task changed or moved flies to it, or home to its parking place when no
 * task is left. A ship that waits on the reader or is blocked holds where
 * it is, and keeps its home and slot, unless its rock has gone. No ship
 * ever jumps: every trip starts where the ship was before the reading.
 */
export class CrewChanges {
  /**
   * Brings every ship in line with the reading at `now`. `onMap` names the
   * tasks the reading puts on the map; `events` are the reading's status
   * changes; `from` is where each ship was before the reading changed any
   * rock, and is read from the fleet when absent. A craft the reading does
   * not list keeps its work, less any task gone from the map. The galaxy
   * must still hold any rock a ship is leaving.
   */
  static apply(
    fleet: Fleet,
    dataset: Dataset,
    events: readonly AtlasEvent[],
    onMap: ReadonlySet<string>,
    now: number,
    from: ReadonlyMap<string, Vector | null> = CrewChanges.places(fleet, now),
  ): Happening[] {
    const status = new Map(
      events.flatMap((e) =>
        e.type === "status-change" ? [[e.agentId, e] as const] : [],
      ),
    );
    const agents = new Map(dataset.agents.map((a) => [a.id, a]));
    return [...fleet.ships.values()].flatMap((ship) =>
      CrewChanges.ship(fleet, ship, {
        agent: agents.get(ship.id),
        event: status.get(ship.id),
        onMap,
        from: from.get(ship.id) ?? null,
        now,
      }),
    );
  }

  /** Where every ship is at `now`, by id. */
  static places(fleet: Fleet, now: number): Map<string, Vector | null> {
    return new Map(
      [...fleet.ships.keys()].map((id) => [id, fleet.position(id, now)]),
    );
  }

  /** Brings one ship in line with its agent in the reading, and says what happened. */
  static ship(
    fleet: Fleet,
    ship: Ship,
    reading: {
      agent: Agent | undefined;
      event: StatusEvent | undefined;
      onMap: ReadonlySet<string>;
      from: Vector | null;
      now: number;
    },
  ): Happening[] {
    const { agent, event, onMap, from, now } = reading;
    const happened: Happening[] = [];
    const trip = ship.trip;
    const work = (agent?.workingOn ?? ship.workingOn).filter((id) =>
      onMap.has(id),
    );
    const changed = work.join("+") !== ship.workingOn.join("+");
    ship.workingOn = work;
    const holds = HOLDS_STILL.has(event?.to ?? ship.status);
    const rehomed = !holds && CrewChanges.rehome(fleet, ship);
    if (event) happened.push(...fleet.apply(event, now));
    else if ((changed || rehomed) && !holds)
      happened.push(...FleetEvents.status(fleet, ship, ship.status, now));
    if (ship.target.kind === "task" && !onMap.has(ship.target.id))
      happened.push(CrewChanges.leave(fleet, ship, now));
    if (!from) return happened;
    const there = fleet.position(ship.id, now) ?? from;
    if (ship.trip === trip && Vectors.distance(from, there) > STILL)
      happened.push(fleet.send(ship, ship.target, now));
    if (ship.trip && ship.trip !== trip) CrewChanges.replan(fleet, ship, from);
    return happened;
  }

  /**
   * Moves a ship's home to the planet of its first task that has one, in a
   * free slot there, and says whether it moved. Call it only for a ship
   * that may leave, since its parking place moves with it.
   */
  static rehome(fleet: Fleet, ship: Ship): boolean {
    const planet = ship.workingOn
      .map((id) => fleet.galaxy.tasks.find((t) => t.id === id))
      .find((t) => t?.planetId)?.planetId;
    if (!planet || planet === ship.home) return false;
    const others = [...fleet.ships.values()].filter((s) => s !== ship);
    ship.home = planet;
    ship.slot = ShipPlaces.freeSlot(others, planet);
    return true;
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

  /** Sends a ship away from a rock that has gone: to its next task when running, else home. */
  static leave(fleet: Fleet, ship: Ship, now: number): Happening {
    return fleet.send(
      ship,
      ShipPlaces.target(fleet.galaxy, ship.status, ship.workingOn, ship.home),
      now,
    );
  }
}
