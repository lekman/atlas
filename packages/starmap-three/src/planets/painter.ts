import type { PlanetColours } from "@atlas/starmap";

import { Noise, type Rgb } from "./noise";
import { type SphereDesign, Surfaces, type Texel } from "./surfaces";

/** A painted texture: RGBA rows from the bottom up, and its night lights when it has any. */
export interface Painted {
  width: number;
  height: number;
  colour: Uint8Array;
  light: Uint8Array | null;
}

/**
 * Surfaces already painted, by design, seed and width. Painting takes about
 * 80 ms a planet at medium detail, so opening the Map again reuses them.
 * The most recently used 48 are kept (16 planets at all three levels);
 * older ones go, so a changing galaxy cannot grow the cache without end.
 */
const KEPT = new Map<string, Painted>();
const KEEP = 48;

/**
 * Paints planet textures into plain pixel arrays, so they need no canvas.
 * Rows run from the bottom (v = 0, the south pole) up, as three.js reads
 * a data texture.
 */
export class Painter {
  /** Paints every pixel with `pixel(column, row)`; lit pixels glow in `night`. */
  static paint(
    width: number,
    height: number,
    pixel: (i: number, j: number) => Texel,
    night: Rgb,
  ): Painted {
    const colour = new Uint8Array(width * height * 4);
    const light = new Uint8Array(width * height * 4);
    let lit = false;
    for (let j = 0; j < height; j++)
      for (let i = 0; i < width; i++) {
        const { c, e = 0 } = pixel(i, j);
        const k = (j * width + i) * 4;
        colour.set([c[0], c[1], c[2], 255], k);
        if (e > 0) lit = true;
        light.set([night[0] * e, night[1] * e, night[2] * e, 255], k);
      }
    return { width, height, colour, light: lit ? light : null };
  }

  /** A sphere design's surface, `width` wide and half as high; painted once, then kept for every later build. */
  static sphere(
    design: SphereDesign,
    seed: number,
    width: number,
    colours: PlanetColours,
  ): Painted {
    const key = `${design}:${seed}:${width}`;
    const ready = KEPT.get(key);
    if (ready) {
      KEPT.delete(key);
      KEPT.set(key, ready);
      return ready;
    }
    const height = width / 2;
    const field = Noise.field(seed);
    const surface = Surfaces.of(colours)[design];
    const paint = (i: number, j: number) => {
      const phi = (1 - (j + 0.5) / height) * Math.PI;
      const theta = ((i + 0.5) / width) * Math.PI * 2;
      const ring = Math.sin(phi);
      return surface(
        field,
        ring * Math.cos(theta),
        Math.cos(phi),
        ring * Math.sin(theta),
      );
    };
    const painted = Painter.paint(
      width,
      height,
      paint,
      Noise.rgb(colours.lights.city),
    );
    KEPT.set(key, painted);
    for (const old of KEPT.keys()) {
      if (KEPT.size <= KEEP) break;
      KEPT.delete(old);
    }
    return painted;
  }

  /** The inhabited inner face of a ring habitat, which wraps round without a seam. */
  static strip(seed: number, colours: PlanetColours): Painted {
    const field = Noise.field(seed);
    const settled = Surfaces.of(colours).settled;
    const paint = (i: number, j: number): Texel => {
      const v = j / 64;
      if (v < 0.05 || v > 0.95) return { c: Noise.rgb(colours.surface.hull) };
      const theta = (i / 512) * Math.PI * 2;
      return settled(
        field,
        Math.cos(theta) * 1.6,
        v * 0.65,
        Math.sin(theta) * 1.6,
      );
    };
    return Painter.paint(512, 64, paint, Noise.rgb(colours.lights.city));
  }
}
