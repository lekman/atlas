import type { PlanetColours } from "@atlas/starmap";
import { DataTexture, LinearFilter } from "three";

import { Noise } from "./noise";
import type { SphereDesign } from "./surfaces";

/** The ramp each row of the table holds, top to bottom, and the design that reads it. */
const ROWS = [
  ["desert", "desert"],
  ["dust", "dust"],
  ["jungle", "jungle"],
  ["settled", "settled"],
  ["ice", "ice"],
  ["isle", "ocean"],
  ["gas", "gas-giant"],
] as const satisfies readonly (readonly [
  keyof PlanetColours["ramps"],
  SphereDesign,
])[];

/** How wide the table is: one texel for each 256th of a ramp. */
const WIDTH = 256;
/** How many rows the table has; the last is spare. */
const HEIGHT = 8;

const TABLES = new WeakMap<PlanetColours, DataTexture>();

/**
 * The galaxy's colour ramps as one small table the surface shader reads:
 * a row for each ramp, the colour at `t` in column `t * 256`, as
 * `Noise.ramp` gives it. One table serves every planet of a galaxy's
 * colours and is kept with them; it is 8 kilobytes.
 */
export class RampLut {
  /** The row a sphere design reads, which is also its number in the shader. */
  static row(design: SphereDesign): number {
    return ROWS.findIndex(([, reader]) => reader === design);
  }

  /** The table's pixels: RGBA, rows from the first ramp up. */
  static pixels(ramps: PlanetColours["ramps"]): Uint8Array {
    const pixels = new Uint8Array(WIDTH * HEIGHT * 4);
    ROWS.forEach(([ramp], row) => {
      for (let i = 0; i < WIDTH; i++) {
        const [r, g, b] = Noise.ramp(ramps[ramp], (i + 0.5) / WIDTH);
        pixels.set([r, g, b, 255], (row * WIDTH + i) * 4);
      }
    });
    return pixels;
  }

  /** The table as a texture, made once for a set of colours and shared by every planet that has them. */
  static texture(colours: PlanetColours): DataTexture {
    const ready = TABLES.get(colours);
    if (ready) return ready;
    const texture = new DataTexture(
      RampLut.pixels(colours.ramps),
      WIDTH,
      HEIGHT,
    );
    texture.magFilter = texture.minFilter = LinearFilter;
    texture.userData = { shared: true };
    texture.needsUpdate = true;
    TABLES.set(colours, texture);
    return texture;
  }
}
