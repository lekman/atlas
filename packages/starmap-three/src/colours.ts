import type { BeamKind, Design } from "@atlas/starmap";

/** Muted surface colours, kept away from the status hues (green, blue, amber, red, grey). */
const SURFACES: Readonly<Record<Design, number>> = {
  desert: 0xcbb994,
  dust: 0x8c6a58,
  jungle: 0x4c7a6c,
  settled: 0x8d8fa8,
  ice: 0xdfe7ee,
  ocean: 0x3d5578,
  "gas-giant": 0xb79a7b,
  "ring-habitat": 0x9aa0a8,
  "belt-station": 0x7f8590,
};

/** The colours the renderer paints with, apart from status, which the view hands in. */
export class Colours {
  /** A planet's surface colour by its design. */
  static surface(design: Design): number {
    return SURFACES[design];
  }

  /** A star's colour: warm white. */
  static readonly STAR = 0xffe6b0;

  /** Belt rock and task rock. */
  static readonly ROCK = 0x8a8478;

  /** A tight beam. */
  static readonly BEAM = 0x66e0ff;

  /** A beam from an outside system: the legend's violet. */
  static readonly OUTSIDE = 0xb48cff;

  /** A beam's colour by its kind: a message keeps the tight beam's cyan, an outside event takes the legend's violet. */
  static beam(kind: BeamKind): number {
    return kind === "outside" ? Colours.OUTSIDE : Colours.BEAM;
  }

  /** A CSS colour such as "#5dffa0" as a number, or grey when it is not one. */
  static parse(css: string): number {
    const hex = /^#([0-9a-f]{6})$/i.exec(css.trim())?.[1];
    return hex ? Number.parseInt(hex, 16) : 0x7d8aa3;
  }
}
