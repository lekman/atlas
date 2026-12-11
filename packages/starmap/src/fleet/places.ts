import { GalaxyLayout } from "../layout";
import type { AgentStatus } from "@atlas/core";

import { type Galaxy, STAR_RADIUS, type Vector } from "../types";
import { Vectors } from "../vectors";
import { PARKING, type Ship, type Target } from "./types";

/** Where ships hold and head: their home planet, their parking slot, and the point a target stands for. */
export class ShipPlaces {
  /** A ship's home: the planet its first item belongs to, else its system's first planet, else null for the star. */
  static home(
    galaxy: Galaxy,
    systemId: string,
    workingOn: readonly string[],
  ): string | null {
    const task = workingOn
      .map((id) => galaxy.tasks.find((t) => t.id === id))
      .find((t) => t?.planetId);
    if (task?.planetId) return task.planetId;
    return galaxy.planets.find((p) => p.systemId === systemId)?.id ?? null;
  }

  /** A parked ship's place: on a ring outside its planet, or around its star. */
  static parking(
    galaxy: Galaxy,
    systemId: string,
    home: string | null,
    slot: number,
    now: number,
  ): Vector {
    const planet = home ? galaxy.planets.find((p) => p.id === home) : undefined;
    const centre = planet
      ? GalaxyLayout.planetAt(galaxy, planet, now)
      : (galaxy.systems.find((s) => s.id === systemId)?.position ?? [0, 0, 0]);
    const radius =
      (planet ? planet.radius : STAR_RADIUS + PARKING.star) +
      PARKING.offset +
      PARKING.slot * slot;
    const angle = slot * 2.4;
    return [
      centre[0] + Math.cos(angle) * radius,
      centre[1] + 1.5,
      centre[2] + Math.sin(angle) * radius,
    ];
  }

  /** The point a target stands for at `now`; a task's point is just outside its rock, or where a held ship keeps it. */
  static at(
    galaxy: Galaxy,
    target: Target,
    systemId: string,
    slot: number,
    now: number,
  ): Vector {
    if (target.kind === "planet")
      return ShipPlaces.parking(galaxy, systemId, target.id, slot, now);
    if (target.kind === "star")
      return ShipPlaces.parking(galaxy, systemId, null, slot, now);
    const task = target.place ?? galaxy.tasks.find((t) => t.id === target.id);
    if (!task) return ShipPlaces.parking(galaxy, systemId, null, slot, now);
    const [x, y, z] = GalaxyLayout.taskAt(galaxy, task, now);
    return Vectors.add([x, y, z], ShipPlaces.standOff(task.size));
  }

  /** How far a ship at work stands off a rock of this radius. */
  static standOff(size: number): Vector {
    return [size + 3.6, 1.3, 0];
  }

  /** Where a status sends a ship: its first task when running, its star when watching, else home. */
  static target(
    galaxy: Galaxy,
    status: AgentStatus,
    workingOn: readonly string[],
    home: string | null,
  ): Target {
    const task = workingOn.find((id) => galaxy.tasks.some((t) => t.id === id));
    if (status === "running" && task) return { kind: "task", id: task };
    if (status === "watching" || !home) return { kind: "star", id: "" };
    return { kind: "planet", id: home };
  }

  /** The lowest parking slot at a home that no ship holds. */
  static freeSlot(
    ships: Iterable<{ home: string | null; slot: number }>,
    home: string | null,
  ): number {
    const taken = new Set(
      [...ships].filter((s) => s.home === home).map((s) => s.slot),
    );
    let slot = 0;
    while (taken.has(slot)) slot++;
    return slot;
  }

  /** The system a ship is in: its parent's, for a craft that stays beside it. */
  static systemOf(ships: ReadonlyMap<string, Ship>, ship: Ship): string {
    const parent =
      ship.parent && !ship.trip ? ships.get(ship.parent) : undefined;
    return parent ? ShipPlaces.systemOf(ships, parent) : ship.systemId;
  }
}
