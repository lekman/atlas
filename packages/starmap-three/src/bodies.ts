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
  private readonly planets = new Map<string, Mesh>();

  /** Builds the bodies for a galaxy with spheres of `segments` segments. */
  build(galaxy: Galaxy, segments: number): void {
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
      const glow = new Mesh(
        new SphereGeometry(STAR_RADIUS * 2.2, segments, segments / 2),
        new MeshBasicMaterial({
          color: Colours.STAR,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        }),
      );
      const light = new PointLight(Colours.STAR, 2.2, 1600, 0);
      for (const body of [star, glow, light]) body.position.copy(at);
      this.group.add(star, glow, light);
      for (const radius of [330, 385]) this.group.add(orbit(radius, 0.06, at));
      this.group.add(Bodies.belt(at, system.id.length * 977 + 13, 300));
    }
    for (const planet of galaxy.planets) {
      const mesh = new Mesh(
        new SphereGeometry(planet.radius * 0.85, segments, segments / 2),
        new MeshStandardMaterial({
          color: Colours.surface(planet.design),
          roughness: 0.9,
        }),
      );
      mesh.name = planet.id;
      this.planets.set(planet.id, mesh);
      const star = galaxy.systems.find((s) => s.id === planet.systemId)
        ?.position ?? [0, 0, 0];
      this.group.add(mesh, orbit(planet.orbit, 0.16, new Vector3(...star)));
    }
  }

  /** Moves each planet to where the frame says it is. */
  update(planets: readonly PlanetDraw[]): void {
    for (const planet of planets)
      this.planets.get(planet.id)?.position.set(...planet.position);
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
