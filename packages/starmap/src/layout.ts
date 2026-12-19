// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Dataset } from "@atlas/core";

import { PlanetDesigns } from "./designs";
import { PLANET_COLOURS, STARS } from "./looks";
import {
  BELT,
  type Design,
  type Galaxy,
  PLANET_ORBITS,
  type PlanetPlace,
  STAR_RADIUS,
  SYSTEM_SPACING,
  type SystemPlace,
  type TaskPlace,
  type Vector,
} from "./types";

const TAU = Math.PI * 2;

/** A number from 0 to 1, fixed for a key and a purpose. */
const unit = (key: string, why: string) =>
  PlanetDesigns.hash(`${key}:${why}`) / 2 ** 32;

/**
 * Where everything sits: each client a system on a ring, each workstream a
 * planet on its own orbit, each item a rock at its planet or in the belt.
 * Every place comes from the ids, so the same data lays out the same way.
 */
export class GalaxyLayout {
  /** The systems, evenly spaced so neighbours sit about 2,470 apart. */
  static systems(dataset: Dataset, own: readonly string[] = []): SystemPlace[] {
    const n = dataset.clients.length;
    const ring = n < 2 ? 0 : SYSTEM_SPACING / (2 * Math.sin(Math.PI / n));
    return dataset.clients.map((client, i) => {
      const angle = (TAU * i) / Math.max(1, n);
      return {
        id: client.id,
        name: client.name,
        position: [Math.cos(angle) * ring, 0, Math.sin(angle) * ring],
        company: client.home === true || own.includes(client.id),
        star: PlanetDesigns.hash(`${client.id}:star`) % STARS.length,
      };
    });
  }

  /** The planets: a client's workstreams in their order, spread across the orbits. */
  static planets(
    dataset: Dataset,
    fixed: Readonly<Record<string, Design>> = {},
  ): PlanetPlace[] {
    const ordered = [...dataset.workstreams].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id),
    );
    const designs = PlanetDesigns.forWorkstreams(ordered, fixed, dataset);
    return ordered.map((workstream) => {
      const siblings = ordered.filter(
        (w) => w.clientId === workstream.clientId,
      );
      const i = siblings.indexOf(workstream);
      const step =
        siblings.length > 1
          ? (PLANET_ORBITS[1] - PLANET_ORBITS[0]) / (siblings.length - 1)
          : 0;
      const orbit = PLANET_ORBITS[0] + i * step;
      return {
        id: workstream.id,
        systemId: workstream.clientId,
        name: workstream.title,
        design: designs.get(workstream.title)!,
        seed: PlanetDesigns.hash(workstream.title),
        radius: 9 + unit(workstream.id, "radius") * 2.5,
        orbit,
        phase: unit(workstream.id, "phase") * TAU,
        speed: 0.0006 * (PLANET_ORBITS[0] / orbit),
      };
    });
  }

  /** The tasks: each item at its planet, or in its system's belt. */
  static tasks(dataset: Dataset, planets: readonly PlanetPlace[]): TaskPlace[] {
    const byId = new Map(planets.map((p) => [p.id, p]));
    return dataset.items.map((item) => {
      const planet = item.workstreamId
        ? byId.get(item.workstreamId)
        : undefined;
      const orbit = planet
        ? planet.radius + 7 + unit(item.id, "orbit") * 10
        : BELT[0] + unit(item.id, "orbit") * (BELT[1] - BELT[0]);
      return {
        id: item.id,
        name: item.title,
        systemId: item.clientId,
        planetId: planet?.id ?? null,
        orbit,
        angle: unit(item.id, "angle") * TAU,
        height: (unit(item.id, "height") - 0.5) * (planet ? 2 : 6),
        size: 1.5 + unit(item.id, "size") * 0.7,
      };
    });
  }

  /** The whole galaxy for a dataset. */
  static build(
    dataset: Dataset,
    fixed: Readonly<Record<string, Design>> = {},
    companies: readonly string[] = [],
  ): Galaxy {
    const planets = GalaxyLayout.planets(dataset, fixed);
    return {
      systems: GalaxyLayout.systems(dataset, companies),
      planets,
      tasks: GalaxyLayout.tasks(dataset, planets),
      colours: PLANET_COLOURS,
      belt: BELT,
      starRadius: STAR_RADIUS,
    };
  }

  /** Where a planet is at `now`, in seconds into the view at pace 1. */
  static planetAt(galaxy: Galaxy, planet: PlanetPlace, now: number): Vector {
    const star = galaxy.systems.find((s) => s.id === planet.systemId)
      ?.position ?? [0, 0, 0];
    const angle = planet.phase + planet.speed * now;
    return [
      star[0] + Math.cos(angle) * planet.orbit,
      star[1],
      star[2] + Math.sin(angle) * planet.orbit,
    ];
  }

  /** Where a task is: around its planet, or in the belt around its star. */
  static taskAt(galaxy: Galaxy, task: TaskPlace, seconds: number): Vector {
    const planet = task.planetId
      ? galaxy.planets.find((p) => p.id === task.planetId)
      : undefined;
    const centre = planet
      ? GalaxyLayout.planetAt(galaxy, planet, seconds)
      : (galaxy.systems.find((s) => s.id === task.systemId)?.position ?? [
          0, 0, 0,
        ]);
    return [
      centre[0] + Math.cos(task.angle) * task.orbit,
      centre[1] + task.height,
      centre[2] + Math.sin(task.angle) * task.orbit,
    ];
  }
}
