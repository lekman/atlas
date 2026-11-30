import type { Design } from "../types";

/** A colour stop on a ramp: from 0 to 1, and a 0xrrggbb colour. */
export type Stop = readonly [number, number];

/** How a design looks: its name in the world's words, its halo, and its air (none for built worlds). */
export interface Look {
  name: string;
  halo: number;
  air: number | null;
}

/**
 * The nine designs' colours, from the first sketch, retuned so that none
 * reads as a status: the sand, rust and gas ambers and the sea and halo
 * blues are at saturation 0.42 or darker, and the station's beacon is
 * violet. `looks.spec.ts` checks every colour here.
 */
export const LOOKS: Readonly<Record<Design, Look>> = {
  desert: { name: "desert world", halo: 0xd9ac7e, air: 0xe8ba87 },
  dust: { name: "red dust world", halo: 0xc98d75, air: 0xd9a07e },
  jungle: { name: "jungle world", halo: 0x65ae7a, air: 0x7fd6a0 },
  settled: { name: "settled world", halo: 0x94c1ff, air: 0x8fc4ff },
  ice: { name: "ice world", halo: 0xbfe0ff, air: 0xd8ecff },
  ocean: { name: "ocean world", halo: 0x79a9d0, air: 0x94c9ff },
  "gas-giant": { name: "gas giant", halo: 0xcaa875, air: 0xe0c79a },
  "ring-habitat": { name: "ring habitat", halo: 0x7fe0d0, air: null },
  "belt-station": { name: "belt station", halo: 0xffc494, air: null },
};

/** Surface ramps, by noise value. */
export const RAMPS = {
  desert: [
    [0.28, 0x5e3b22],
    [0.45, 0xa98562],
    [0.6, 0xcfa978],
    [0.78, 0xecd09a],
  ],
  dust: [
    [0.28, 0x3a1c14],
    [0.45, 0x8a3f23],
    [0.62, 0x8a4527],
    [0.78, 0xd9a47e],
  ],
  jungle: [
    [0.46, 0x1c4a22],
    [0.58, 0x2f6e2b],
    [0.7, 0x5f9140],
    [0.8, 0x86a85a],
  ],
  settled: [
    [0.5, 0xb7a57a],
    [0.525, 0x4f7a3a],
    [0.62, 0x2f5a2c],
    [0.72, 0x7a6a4c],
    [0.8, 0xd8d4cc],
  ],
  ice: [
    [0.3, 0x8fb0cc],
    [0.5, 0xd6e5f0],
    [0.72, 0xffffff],
  ],
  isle: [
    [0.66, 0xc2b280],
    [0.7, 0x4a7a3c],
    [0.8, 0x2f5a2c],
  ],
  gas: [
    [0, 0x5e4630],
    [0.35, 0xb08f66],
    [0.6, 0xe0cda6],
    [0.85, 0x9a7a59],
    [1, 0xd9b98a],
  ],
} as const satisfies Record<string, readonly Stop[]>;

/** Seas, caps, cloud, rock and hulls. */
export const SURFACE = {
  seaDeep: 0x092042,
  seaShallow: 0x176385,
  jungleSeaDeep: 0x0c2c30,
  jungleSeaShallow: 0x186058,
  oceanDeep: 0x062446,
  oceanShallow: 0x176385,
  cap: 0xe8ecf0,
  cloud: 0xeceeee,
  crack: 0x3a5c7c,
  darkRock: 0x463024,
  basalt: 0x281816,
  stationRock: 0x6f6558,
  hull: 0x272c35,
  hullLight: 0x2f3540,
  hullDark: 0x20242c,
  seam: 0x14171c,
  rings: 0xb9a27a,
} as const;

/** Lights that come on: decoration, never a status hue. */
export const LIGHTS = {
  city: 0xffd094,
  portWarm: 0xffd9a0,
  portCool: 0x9fd8ff,
  beaconTop: 0xb48cff,
  beaconBottom: 0xdfeaff,
} as const;

/**
 * The legend's marks: a message (the tight beam), an event from an outside
 * system, and a ship in transit. Working and waiting use the status hues.
 * The beam keeps the first sketch's cyan, close to the watching blue; it is
 * an event, not decoration, so the decoration check leaves it out.
 */
export const MARKS = {
  message: 0x66e0ff,
  outside: 0xb48cff,
  transit: 0xc8d2e0,
} as const;

/** The colours planets are painted with, as the galaxy hands them to a renderer. */
export interface PlanetColours {
  looks: typeof LOOKS;
  ramps: typeof RAMPS;
  surface: typeof SURFACE;
  lights: typeof LIGHTS;
}

/** The colours every galaxy carries. */
export const PLANET_COLOURS: PlanetColours = {
  looks: LOOKS,
  ramps: RAMPS,
  surface: SURFACE,
  lights: LIGHTS,
};
