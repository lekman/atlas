// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import type { PlanetColours, PlanetPlace } from "@atlas/starmap";
import { Group, Mesh, RingGeometry, SphereGeometry } from "three";

import { type Built, BuiltWorlds } from "./built";
import { Painter } from "./painter";
import { RingBands } from "./ring-bands";
import { SurfaceShader } from "./surface-shader";
import type { SphereDesign } from "./surfaces";
import { Textures } from "./textures";

/** Builds each planet in its design, at a level of detail. */
export class Worlds {
  /** The planet's group, centred on the planet, and how it turns with time. */
  static build(
    planet: PlanetPlace,
    colours: PlanetColours,
    detail: { segments: number; textureWidth: number },
  ): Built {
    if (planet.design === "ring-habitat")
      return BuiltWorlds.ringHabitat(planet.radius, planet.seed, colours);
    if (planet.design === "belt-station")
      return BuiltWorlds.beltStation(planet.radius, planet.seed, colours);
    return Worlds.sphere(planet, planet.design, colours, detail);
  }

  /** A painted sphere with its air and halo, and rings for the gas giant. */
  static sphere(
    planet: PlanetPlace,
    design: SphereDesign,
    colours: PlanetColours,
    detail: { segments: number; textureWidth: number },
  ): Built {
    const look = colours.looks[design];
    const { seed } = planet;
    const group = new Group();
    const radius =
      design === "gas-giant" ? planet.radius : planet.radius * 0.85;
    const surface = SurfaceShader.apply(
      Textures.surface(
        Painter.sphere(design, seed, detail.textureWidth, colours),
        {
          roughness: design === "ocean" || design === "ice" ? 0.55 : 0.9,
        },
      ),
      { design, seed, radius, textureWidth: detail.textureWidth },
      colours,
    );
    const ball = new Mesh(
      new SphereGeometry(
        radius,
        detail.segments,
        Math.round(detail.segments * 0.66),
      ),
      surface,
    );
    ball.name = planet.id;
    group.add(ball, Textures.glow(look.halo, planet.radius * 3.4, 0.13));
    if (look.air !== null)
      group.add(Textures.atmosphere(radius * 1.035, look.air));
    if (design === "gas-giant") {
      const rings = new Mesh(
        new RingGeometry(radius * 1.3, radius * 1.9, 96, 1),
        RingBands.material(colours.surface.rings, radius * 1.3, radius * 1.9),
      );
      rings.rotation.x = Math.PI / 2 - 0.3;
      group.add(rings);
    }
    group.rotation.z = ((seed % 7) - 3) * 0.07;
    return { group, spin: (time) => void (ball.rotation.y = time * 0.03) };
  }
}
