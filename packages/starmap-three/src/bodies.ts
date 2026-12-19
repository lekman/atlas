// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Galaxy, PlanetDraw } from "@atlas/starmap";
import {
  AmbientLight,
  BufferGeometry,
  Group,
  type InstancedMesh,
  LineBasicMaterial,
  LineLoop,
  type Texture,
  Vector3,
} from "three";

import { Belts } from "./belts";
import { Disposal } from "./disposal";
import { type Built, Worlds } from "./planets";
import { SkyLight } from "./sky-light";
import { type Star, Stars } from "./stars";

/** A flat circle of the given radius around `centre`, as an orbit line. */
const orbit = (radius: number, opacity: number, centre: Vector3): LineLoop => {
  const points = Array.from({ length: 256 }, (_, i) => {
    const a = (i / 256) * Math.PI * 2;
    return new Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  });
  const line = new LineLoop(
    new BufferGeometry().setFromPoints(points),
    new LineBasicMaterial({
      color: 0x5f86b8,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  line.position.copy(centre);
  return line;
};

/**
 * The galaxy's bodies, as the first sketch drew them: each star churning in
 * its kind's colours with its glow, haze and light; each planet on its
 * orbit with a ring of rubble; and each system's belt of 1,100 rocks, all
 * under a faint blue ambient light.
 */
export class Bodies {
  /** The group that holds every body. */
  readonly group = new Group();
  private readonly planets = new Map<
    string,
    { built: Built; rubble: InstancedMesh }
  >();
  private stars: Star[] = [];
  private belts: InstancedMesh[] = [];
  private sky: Texture | null = null;

  /** Builds the bodies for a galaxy at a level of detail. */
  build(
    galaxy: Galaxy,
    detail: { segments: number; textureWidth: number },
  ): void {
    Disposal.free(this.group);
    this.group.clear();
    this.planets.clear();
    this.group.add(new AmbientLight(0x8fa6c8, 0.24));
    this.stars = galaxy.systems.map((system) =>
      Stars.build(
        system,
        galaxy.colours.stars[system.star] ?? galaxy.colours.stars[0]!,
        galaxy.starRadius,
        detail.segments,
      ),
    );
    this.belts = galaxy.systems.map((system, i) => {
      const belt = Belts.belt(galaxy.belt[0], galaxy.belt[1], i * 977 + 13);
      belt.position.set(...system.position);
      const centre = new Vector3(...system.position);
      this.group.add(
        belt,
        orbit(galaxy.belt[0], 0.06, centre),
        orbit(galaxy.belt[1], 0.06, centre),
      );
      return belt;
    });
    for (const star of this.stars) this.group.add(star.group);
    for (const planet of galaxy.planets) {
      const built = Worlds.build(planet, galaxy.colours, detail);
      const rubble = Belts.rubble(planet.radius, planet.seed);
      const star = galaxy.systems.find((s) => s.id === planet.systemId)
        ?.position ?? [0, 0, 0];
      SkyLight.light(built.group, this.sky);
      this.planets.set(planet.id, { built, rubble });
      this.group.add(
        built.group,
        rubble,
        orbit(planet.orbit, 0.16, new Vector3(...star)),
      );
    }
  }

  /** Lights the planets from the sky's environment map, now and after every build. */
  light(environment: Texture | null): void {
    if (environment === this.sky) return;
    this.sky = environment;
    for (const { built } of this.planets.values())
      SkyLight.light(built.group, environment);
  }

  /** Moves each planet and its rubble to where the frame says, and turns everything for `time`. */
  update(planets: readonly PlanetDraw[], time: number): void {
    for (const planet of planets) {
      const body = this.planets.get(planet.id);
      if (!body) continue;
      body.built.group.position.set(...planet.position);
      body.rubble.position.set(...planet.position);
      body.rubble.rotation.y = time * 0.006;
      body.built.spin(time);
    }
    for (const star of this.stars) star.churn(time);
    for (const belt of this.belts) belt.rotation.y = time * 0.0004;
  }
}
