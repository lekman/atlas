// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Seeded } from "../random";
import { Blackbody } from "./blackbody";
import { Magnitudes } from "./magnitudes";
import type { Direction, SkyFrame } from "./sky-frame";

/** The stars as buffers for one draw: directions, colours in scene light, and point sizes in pixels. */
export interface StarBuffers {
  positions: Float32Array;
  colours: Float32Array;
  sizes: Float32Array;
}

/** The share of ordinary stars that crowd into the galactic band. */
const BAND = 0.55;

/**
 * The star catalogue. Adapted from Starfall (MIT, e01.ai): a little over
 * half the stars crowd into a band along the galactic plane, the rest are
 * spread over the whole sky, and the bright few come first. Every prefix of
 * the catalogue is a fair sample, so a lower tier draws fewer stars by
 * drawing only the start of the same buffer.
 */
export class StarCatalogue {
  /** `count` stars for a sky frame, from a seeded random source. */
  static build(count: number, frame: SkyFrame, random: Seeded): StarBuffers {
    const positions = new Float32Array(count * 3);
    const colours = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const bright = i < Magnitudes.BRIGHT;
      const inBand = !bright && random.next() < BAND;
      positions.set(
        inBand ? StarCatalogue.inBand(frame, random) : random.direction(),
        i * 3,
      );
      const light = Magnitudes.light(random, bright);
      const colour = Blackbody.star(light.temperature);
      colours.set(
        colour.map((c) => c * light.gain),
        i * 3,
      );
      sizes[i] = light.size;
    }
    return { positions, colours, sizes };
  }

  /** A direction near the galactic plane: a turn around it, and a small normal spread off it. */
  static inBand(frame: SkyFrame, random: Seeded): Direction {
    const { x, normal, z } = frame.galactic;
    const angle = random.between(0, Math.PI * 2);
    const off = random.gauss() * 0.085;
    const d = [0, 1, 2].map(
      (k) =>
        x[k]! * Math.cos(angle) + z[k]! * Math.sin(angle) + normal[k]! * off,
    );
    const length = Math.hypot(...d);
    return d.map((c) => c / length) as never;
  }
}
