// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { PlanetColours } from "@atlas/starmap";
import {
  BackSide,
  BoxGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  RingGeometry,
  TorusGeometry,
} from "three";

import { Painter } from "./painter";
import { Textures } from "./textures";

/** A built world and how it turns with time. */
export interface Built {
  group: Group;
  spin(time: number): void;
}

const dark = Textures.dark;
const hull = Textures.hull;

/** The two built designs: a ring habitat and a belt station. */
export class BuiltWorlds {
  /** A spun band with a landscape on its inner face and plated machinery outside. */
  static ringHabitat(
    radius: number,
    seed: number,
    colours: PlanetColours,
  ): Built {
    const group = new Group();
    const band = new Group();
    const r = radius * 0.92;
    const wide = radius * 0.42;
    band.add(
      new Mesh(
        new CylinderGeometry(r, r, wide, 128, 1, true),
        Object.assign(
          Textures.surface(Painter.strip(seed, colours), {
            roughness: 0.8,
            glow: 0.8,
          }),
          { side: BackSide },
        ),
      ),
      new Mesh(
        new CylinderGeometry(r * 1.035, r * 1.035, wide * 1.08, 128, 1, true),
        hull(seed, 14, 1, colours),
      ),
    );
    for (const sign of [-1, 1]) {
      const wall = new Mesh(
        new RingGeometry(r * 0.972, r * 1.035, 128),
        dark(colours),
      );
      wall.rotation.x = Math.PI / 2;
      wall.position.y = sign * wide * 0.54;
      band.add(wall);
    }
    group.add(
      band,
      Textures.glow(colours.looks["ring-habitat"].halo, radius * 3.4, 0.13),
    );
    group.rotation.set(0.95, 0, 0.35);
    return { group, spin: (time) => void (band.rotation.y = time * 0.02) };
  }

  /** A hollowed rock with a spinning wheel on spokes, docks, and two beacons. */
  static beltStation(
    radius: number,
    seed: number,
    colours: PlanetColours,
  ): Built {
    const group = new Group();
    const core = new Mesh(
      new IcosahedronGeometry(1, 1),
      new MeshStandardMaterial({
        color: colours.surface.stationRock,
        roughness: 1,
        flatShading: true,
      }),
    );
    core.scale.set(radius * 0.4, radius * 0.32, radius * 0.48);
    const wheel = new Group();
    const torus = new Mesh(
      new TorusGeometry(radius * 0.82, radius * 0.085, 10, 72),
      hull(seed, 16, 1, colours),
    );
    torus.rotation.x = Math.PI / 2;
    wheel.add(torus);
    for (const axis of ["x", "z"] as const) {
      const spoke = new Mesh(
        new CylinderGeometry(radius * 0.02, radius * 0.02, radius * 1.64, 6),
        dark(colours),
      );
      spoke.rotation[axis === "x" ? "z" : "x"] = Math.PI / 2;
      wheel.add(spoke);
    }
    group.add(
      core,
      wheel,
      new Mesh(
        new CylinderGeometry(radius * 0.07, radius * 0.07, radius * 1.5, 10),
        dark(colours),
      ),
    );
    for (const sign of [-1, 1]) {
      const dock = new Mesh(
        new BoxGeometry(radius * 0.3, radius * 0.08, radius * 0.3),
        hull(seed + 7, 1, 0.3, colours),
      );
      dock.position.y = sign * radius * 0.75;
      group.add(dock);
    }
    const top = Textures.glow(colours.lights.beaconTop, radius * 0.3, 0.9);
    top.position.y = radius * 0.82;
    const bottom = Textures.glow(
      colours.lights.beaconBottom,
      radius * 0.24,
      0.9,
    );
    bottom.position.y = -radius * 0.82;
    group.add(
      top,
      bottom,
      Textures.glow(colours.looks["belt-station"].halo, radius * 3.4, 0.13),
    );
    group.rotation.set(0.5, 0, 0.3);
    return {
      group,
      spin: (time) => {
        wheel.rotation.y = time * 0.12;
        core.rotation.y = time * 0.004;
      },
    };
  }
}
