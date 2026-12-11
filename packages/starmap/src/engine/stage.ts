import type { Stage } from "../camera";
import type { Cast } from "../director";
import { type Fleet, ShipPlaces } from "../fleet";
import { GalaxyLayout } from "../layout";
import type { Galaxy } from "../types";
import { Draw } from "./draw";

/** What the camera and the director see of the fleet and the layout at one moment. */
export class Stages {
  /** Positions for the camera rig. */
  static stage(
    fleet: Fleet,
    galaxy: Galaxy,
    now: number,
    reducedMotion: boolean,
  ): Stage {
    const at = Draw.clock(now, reducedMotion);
    const ships = new Map(
      Draw.ships(fleet, galaxy, now, reducedMotion).map((s) => [s.id, s]),
    );
    return {
      ship: (id) => {
        const ship = ships.get(id);
        return ship
          ? {
              position: ship.position,
              transit: ship.mode === "transit",
              task: ship.laser,
            }
          : null;
      },
      planet: (id) => {
        const planet = galaxy.planets.find((p) => p.id === id);
        return planet
          ? {
              position: GalaxyLayout.planetAt(galaxy, planet, at),
              radius: planet.radius,
            }
          : null;
      },
      system: (id) => galaxy.systems.find((s) => s.id === id)?.position ?? null,
      systems: () => galaxy.systems.map((s) => s.position),
    };
  }

  /** The subjects the director may fall back on. */
  static cast(fleet: Fleet, galaxy: Galaxy): Cast {
    return {
      ships: [...fleet.ships.values()].map((s) => ({
        id: s.id,
        systemId: ShipPlaces.systemOf(fleet.ships, s),
        working: s.mode === "working",
      })),
      planets: galaxy.planets.map((p) => ({ id: p.id, systemId: p.systemId })),
      systems: galaxy.systems.map((s) => s.id),
    };
  }
}
