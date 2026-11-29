import type { PlanetColours } from "@atlas/starmap";

import { Seeded } from "../random";
import { Noise, type Rgb } from "./noise";
import type { Painted } from "./painter";

/** Plated metal with lit ports, for stations and the outside of habitats. */
export class HullPainter {
  /** A 256 by 128 hull texture for a seed. */
  static paint(seed: number, colours: PlanetColours): Painted {
    const width = 256;
    const height = 128;
    const { surface, lights } = colours;
    const random = new Seeded(seed);
    const colour = new Uint8Array(width * height * 4);
    const light = new Uint8Array(width * height * 4);
    const fill = (
      target: Uint8Array,
      x: number,
      y: number,
      w: number,
      h: number,
      c: Rgb,
    ) => {
      for (let j = Math.max(0, y); j < Math.min(height, y + h); j++)
        for (let i = Math.max(0, x); i < Math.min(width, x + w); i++)
          target.set([c[0], c[1], c[2], 255], (j * width + i) * 4);
    };
    const at = (size: number) => Math.floor(random.next() * size);
    fill(colour, 0, 0, width, height, Noise.rgb(surface.hull));
    fill(light, 0, 0, width, height, [0, 0, 0]);
    for (let n = 0; n < 70; n++) {
      const shade = Noise.rgb(
        random.next() < 0.5 ? surface.hullLight : surface.hullDark,
      );
      fill(colour, at(width), at(height), 8 + at(40), 6 + at(26), shade);
    }
    for (let n = 0; n < 16; n++)
      fill(colour, at(width), 0, 1, height, Noise.rgb(surface.seam));
    for (let n = 0; n < 6; n++)
      fill(colour, 0, at(height), width, 1, Noise.rgb(surface.seam));
    for (let n = 0; n < 90; n++) {
      const x = at(width);
      const y = at(height);
      const w = 1 + at(3);
      const port = Noise.rgb(
        random.next() < 0.75 ? lights.portWarm : lights.portCool,
      );
      fill(colour, x, y, w, 1, port);
      fill(light, x, y, w, 1, port);
    }
    return { width, height, colour, light };
  }
}
