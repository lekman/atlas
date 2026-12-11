import { ShipName } from "@atlas/core";
import type { AgentStatus, AtlasEvent, Dataset } from "@atlas/core";

import { Travel } from "../travel";
import type { Galaxy, Vector } from "../types";
import { FleetEvents } from "./events";
import { ShipPlaces } from "./places";
import { ShipKinds } from "./ship-kind";
import { HOLD } from "./types";
import type { Happening, Ship, ShipMode, Target } from "./types";

/**
 * The ships and where they are. Events change them through FleetEvents;
 * trips end in `step`; `position` says where a ship is at any moment. Time
 * is always passed in, so a scripted day replays the same way every run.
 */
export class Fleet {
  /** Every ship, by agent id. */
  readonly ships = new Map<string, Ship>();

  constructor(readonly galaxy: Galaxy) {}

  /** The fleet for a dataset, each ship where its status puts it; `carriers` are the agents drawn as the carrier. */
  static fromDataset(
    dataset: Dataset,
    galaxy: Galaxy,
    carriers: readonly string[] = [],
  ): Fleet {
    const fleet = new Fleet(galaxy);
    const clientOf = new Map(dataset.groups.map((g) => [g.id, g.clientId]));
    for (const agent of dataset.agents) {
      const ship = fleet.add(
        agent.id,
        agent.name,
        clientOf.get(agent.groupId) ?? "",
        agent.status,
        agent.workingOn,
      );
      ship.name = ShipName.of(agent) ?? agent.name;
      ship.kind = ShipKinds.of(agent, dataset.accounts, carriers);
    }
    return fleet;
  }

  /** Adds a ship, holding where its status puts it. */
  add(
    id: string,
    name: string,
    systemId: string,
    status: AgentStatus,
    workingOn: string[],
  ): Ship {
    const home = ShipPlaces.home(this.galaxy, systemId, workingOn);
    const slot = ShipPlaces.freeSlot(this.ships.values(), home);
    const target = ShipPlaces.target(this.galaxy, status, workingOn, home);
    const ship: Ship = {
      id,
      name,
      agentName: name,
      systemId,
      status,
      mode: HOLD[status],
      workingOn,
      home,
      slot,
      target,
      trip: null,
      parent: null,
      kind: "agent",
    };
    this.ships.set(id, ship);
    return ship;
  }

  /** Applies one event at `now`, and says what happened. */
  apply(event: AtlasEvent, now: number): Happening[] {
    return FleetEvents.apply(this, event, now);
  }

  /** Ends trips that are over at `now`, and says which ships arrived. */
  step(now: number): Happening[] {
    const arrived: Happening[] = [];
    for (const ship of this.ships.values()) {
      if (!ship.trip || now - ship.trip.startedAt < ship.trip.plan.duration)
        continue;
      ship.trip = null;
      ship.mode = HOLD[ship.status];
      const systems = [ship.systemId];
      arrived.push({ kind: "arrived", ship: ship.id, systems });
    }
    return arrived;
  }

  /** Where a ship is at `now`. */
  position(id: string, now: number): Vector | null {
    const ship = this.ships.get(id);
    if (!ship) return null;
    if (ship.parent && !ship.trip) {
      const beside = this.position(ship.parent, now);
      if (beside) return [beside[0] + 3, beside[1] + 1, beside[2] + 3];
    }
    const there = ShipPlaces.at(
      this.galaxy,
      ship.target,
      ship.systemId,
      ship.slot,
      now,
    );
    if (!ship.trip) return there;
    return Travel.position(
      { ...ship.trip.plan, to: there },
      now - ship.trip.startedAt,
    );
  }

  /** Holds a ship where it is, in a new mode; a ship in flight keeps flying. */
  hold(ship: Ship, mode: ShipMode): void {
    if (!ship.trip) ship.mode = mode;
  }

  /** Sends a ship on a trip to a target, possibly in another system. */
  send(ship: Ship, target: Target, now: number): Happening {
    const from = this.position(ship.id, now) ?? [0, 0, 0];
    const task =
      target.kind === "task"
        ? this.galaxy.tasks.find((t) => t.id === target.id)
        : undefined;
    const planet =
      target.kind === "planet"
        ? this.galaxy.planets.find((p) => p.id === target.id)
        : undefined;
    const into = task?.systemId ?? planet?.systemId ?? ship.systemId;
    const systems = [...new Set([ship.systemId, into])];
    ship.systemId = into;
    ship.target = target;
    const to = ShipPlaces.at(this.galaxy, target, into, ship.slot, now);
    const stars = this.galaxy.systems.map((s) => s.position);
    ship.trip = { plan: Travel.plan(from, to, stars), startedAt: now };
    ship.mode = "transit";
    return {
      kind: "departed",
      ship: ship.id,
      systems,
      interstellar: ship.trip.plan.tier === "star",
    };
  }
}
