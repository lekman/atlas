import type { Fleet, Ship } from "../fleet";
import { ShipPlaces } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Minerals } from "../looks";
import { Heading } from "./heading";
import { Mining } from "./mining";
import type { Galaxy, Vector } from "../types";
import {
  type BeamDraw,
  BEAM_LIFE,
  type PlanetDraw,
  type ShipDraw,
  type TaskDraw,
} from "./types";

/**
 * The draw lists for one moment: every ship where the fleet puts it, with
 * its laser on the rock it mines, and every task's rock. Under reduced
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
    const where = (ship: Ship): Vector =>
      reducedMotion
        ? Draw.still(fleet, galaxy, ship, at)
        : (fleet.position(ship.id, now) ?? [0, 0, 0]);
    return [...fleet.ships.values()].map((ship) => {
      const position = where(ship);
      const rock = Mining.rock(fleet, galaxy, ship, at, where);
      const laser = rock && Mining.hit(rock, position);
      return {
        id: ship.id,
        name: ship.name,
        ...(ship.name === ship.agentName ? {} : { agentName: ship.agentName }),
        systemId: ShipPlaces.systemOf(fleet.ships, ship),
        position,
        mode: reducedMotion && ship.trip ? "parked" : ship.mode,
        status: ship.status,
        kind: ship.kind,
        laser,
        rock,
        ...Heading.of(fleet, ship, position, laser, now, reducedMotion),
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
      ore: Minerals.look(task.id),
    }));
  }

  /** Every planet where it is on its orbit. */
  static planets(
    galaxy: Galaxy,
    now: number,
    reducedMotion: boolean,
  ): PlanetDraw[] {
    const at = Draw.clock(now, reducedMotion);
    return galaxy.planets.map((planet) => ({
      id: planet.id,
      position: GalaxyLayout.planetAt(galaxy, planet, at),
    }));
  }

  /**
   * How a beam of a given age and life looks: it fades in and out, and a
   * pulse crosses in the first 4 seconds. A beam that lives longer settles
   * to a fainter light after its first 7 seconds, with packets streaming
   * along it. Under reduced motion it simply shows for its life, and nothing
   * moves.
   */
  static beam(
    age: number,
    reducedMotion = false,
    life: number = BEAM_LIFE,
  ): Pick<BeamDraw, "opacity" | "pulse" | "pulseOpacity" | "stream" | "still"> {
    const long = life > BEAM_LIFE;
    if (reducedMotion)
      return {
        opacity: long ? 0.6 : 0.9,
        pulse: 0.5,
        pulseOpacity: 0,
        stream: long ? 0.7 : 0,
        still: true,
      };
    const smooth = (t: number) => {
      const c = Math.min(1, Math.max(0, t));
      return c * c * (3 - 2 * c);
    };
    const shown = smooth(age / 0.8) * (1 - smooth((age - (life - 2)) / 2));
    const settled = long ? 0.55 + 0.35 * (1 - smooth((age - 5) / 2)) : 0.9;
    return {
      opacity: shown * settled,
      pulse: smooth(age / 4),
      pulseOpacity: age < 4 ? 1 : 1 - smooth((age - 4) / 1.5),
      stream: long ? shown : 0,
      still: false,
    };
  }
}
