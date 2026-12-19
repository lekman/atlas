// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { AgentStatus, AtlasEvent } from "@atlas/core";

import type { Fleet } from "./fleet";
import { OutsideEvents } from "./outside";
import { ShipPlaces } from "./places";
import { HOLD, type Happening, type Ship } from "./types";

/**
 * What each Atlas event does to the fleet: a message is a tight beam; a
 * status change sends a ship to work, home or to its star, or holds it
 * waiting on the reader or blocked; a launch adds a small craft by its
 * parent, and a return takes it away. An event from an outside system
 * lands on the task or client it concerns.
 */
export class FleetEvents {
  /** Applies one event at `now`, and says what happened. */
  static apply(fleet: Fleet, event: AtlasEvent, now: number): Happening[] {
    switch (event.type) {
      case "agent-message": {
        const from = fleet.ships.get(event.from);
        const to = fleet.ships.get(event.to);
        if (!from || !to) return [];
        const systems = [
          ...new Set([
            ShipPlaces.systemOf(fleet.ships, from),
            ShipPlaces.systemOf(fleet.ships, to),
          ]),
        ];
        return [
          { kind: "beam", from: from.id, to: to.id, systems, text: event.text },
        ];
      }
      case "status-change": {
        const ship = fleet.ships.get(event.agentId);
        return ship ? FleetEvents.status(fleet, ship, event.to, now) : [];
      }
      case "agent-launched": {
        const parent = fleet.ships.get(event.parentId);
        if (!parent) return [];
        const system = ShipPlaces.systemOf(fleet.ships, parent);
        const craft = fleet.add(
          event.agentId,
          event.name,
          system,
          "running",
          event.workingOn ?? [],
        );
        if (!event.workingOn?.length) craft.parent = parent.id;
        return [
          {
            kind: "launched",
            ship: craft.id,
            parent: parent.id,
            systems: [system],
          },
        ];
      }
      case "agent-returned": {
        const craft = fleet.ships.get(event.agentId);
        if (!craft) return [];
        const system = ShipPlaces.systemOf(fleet.ships, craft);
        fleet.ships.delete(craft.id);
        return [
          {
            kind: "returned",
            ship: craft.id,
            parent: null,
            systems: [system],
          },
        ];
      }
      case "signal":
      case "external":
        return OutsideEvents.apply(fleet.galaxy, event);
      default:
        return [];
    }
  }

  /** A status change: where it sends the ship, and what the camera should know. */
  static status(
    fleet: Fleet,
    ship: Ship,
    status: AgentStatus,
    now: number,
  ): Happening[] {
    ship.status = status;
    const systems = [ShipPlaces.systemOf(fleet.ships, ship)];
    // A craft with no work of its own stays beside its parent, whatever its status.
    if (
      ship.parent &&
      !ship.workingOn.length &&
      status !== "waiting" &&
      status !== "blocked" &&
      status !== "error"
    ) {
      fleet.hold(ship, HOLD[status]);
      return [];
    }
    if (status === "waiting") {
      fleet.hold(ship, "waiting");
      return [{ kind: "needs", ship: ship.id, systems }];
    }
    if (status === "blocked" || status === "error") {
      fleet.hold(ship, "blocked");
      return [{ kind: "blocked", ship: ship.id, systems }];
    }
    const target = ShipPlaces.target(
      fleet.galaxy,
      status,
      ship.workingOn,
      ship.home,
    );
    // A ship held where its task was must still fly to the task's new place.
    const same =
      target.kind === ship.target.kind &&
      target.id === ship.target.id &&
      !ship.target.place;
    if (same) {
      fleet.hold(ship, HOLD[status]);
      return [];
    }
    return [fleet.send(ship, target, now)];
  }
}
