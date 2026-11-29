import type { Galaxy, PlanetDraw } from "@atlas/starmap";
import {
  AmbientLight,
  BufferGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineLoop,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  Vector3,
} from "three";

import { Colours } from "./colours";
import { Disposal } from "./disposal";
import { type Built, Textures, Worlds } from "./planets";
import { Seeded } from "./random";

const STAR_RADIUS = 16;

/** A flat circle of the given radius, as an orbit line. */
const orbit = (radius: number, opacity: number, centre: Vector3): LineLoop => {
  const line = new LineLoop(
    new BufferGeometry().setFromPoints(
      Array.from(
        { length: 128 },
        (_, i) =>
          new Vector3(
            Math.cos((i / 128) * Math.PI * 2) * radius,
            0,
            Math.sin((i / 128) * Math.PI * 2) * radius,
          ),
      ),
    ),
    new LineBasicMaterial({ color: 0x5a6478, transparent: true, opacity }),
  );
  line.position.copy(centre);
  return line;
};

/** The galaxy's bodies: each star with its light and glow, each planet on its orbit, and each belt. */
export class Bodies {
  /** The group that holds every body. */
  readonly group = new Group();
  private readonly planets = new Map<string, Built>();

  /** Builds the bodies for a galaxy at a level of detail. */
  build(
    galaxy: Galaxy,
    detail: { segments: number; textureWidth: number },
  ): void {
    const { segments } = detail;
    Disposal.free(this.group);
    this.group.clear();
    this.planets.clear();
    this.group.add(new AmbientLight(0x8a96ad, 1.3));
    for (const system of galaxy.systems) {
      const at = new Vector3(...system.position);
      const star = new Mesh(
        new SphereGeometry(STAR_RADIUS, segments, segments / 2),
        new MeshBasicMaterial({ color: Colours.STAR }),
      );
      const glow = Textures.glow(Colours.STAR, 130, 0.55);
      const haze = Textures.glow(Colours.STAR, 420, 0.12);
      const light = new PointLight(Colours.STAR, 2.2, 1600, 0);
      for (const body of [star, glow, haze, light]) body.position.copy(at);
      this.group.add(star, glow, haze, light);
      for (const radius of [330, 385]) this.group.add(orbit(radius, 0.06, at));
      this.group.add(Bodies.belt(at, system.id.length * 977 + 13, 300));
    }
    for (const planet of galaxy.planets) {
      const built = Worlds.build(planet, galaxy.colours, detail);
      this.planets.set(planet.id, built);
      const mesh = built.group;
      const star = galaxy.systems.find((s) => s.id === planet.systemId)
        ?.position ?? [0, 0, 0];
      this.group.add(mesh, orbit(planet.orbit, 0.16, new Vector3(...star)));
    }
  }

  /** Moves each planet to where the frame says it is, turned for `time`. */
  update(planets: readonly PlanetDraw[], time: number): void {
    for (const planet of planets) {
      const built = this.planets.get(planet.id);
      built?.group.position.set(...planet.position);
      built?.spin(time);
    }
  }

  /** A ring of small rocks between 330 and 385 from the star. */
  static belt(centre: Vector3, seed: number, count: number): InstancedMesh {
    const random = new Seeded(seed);
    const rocks = new InstancedMesh(
      new IcosahedronGeometry(0.6, 0),
      new MeshStandardMaterial({ color: Colours.ROCK, flatShading: true }),
      count,
    );
    const place = new Matrix4();
    for (let i = 0; i < count; i++) {
      const angle = random.between(0, Math.PI * 2);
      const radius = random.between(330, 385);
      const size = 0.4 + random.next() * random.next() * 2.4;
      place
        .makeScale(size, size, size)
        .setPosition(
          centre.x + Math.cos(angle) * radius,
          centre.y + random.between(-6, 6),
          centre.z + Math.sin(angle) * radius,
        );
      rocks.setMatrixAt(i, place);
    }
    return rocks;
  }
}
