import { PlanetDesigns } from "../designs";

/** The minerals a rock may hold. */
export const MINERALS = [
  "gold",
  "copper",
  "platinum",
  "amethyst",
  "sapphire",
  "peridot",
  "rubellite",
] as const;

/** One mineral. */
export type Mineral = (typeof MINERALS)[number];

/** How a mineral sits in its rock: metal in veins and nuggets, or crystals that stand out of it. */
export type OreForm = "metal" | "crystal";

/** How a mineral looks: its form, its own colour, and the colour of its highlights. */
export interface MineralLook {
  form: OreForm;
  colour: number;
  glint: number;
}

/**
 * The minerals' colours. None reads as a status, as for the planets: gold
 * and copper keep a dark base and a pale highlight, because bright amber
 * means a ship needs the reader. `minerals.spec.ts` checks every one.
 */
export const MINERAL_LOOKS: Readonly<Record<Mineral, MineralLook>> = {
  gold: { form: "metal", colour: 0x8b6914, glint: 0xf2dfa6 },
  copper: { form: "metal", colour: 0x7c5640, glint: 0xe8ccb8 },
  platinum: { form: "metal", colour: 0x9aa0a8, glint: 0xf2f4f8 },
  amethyst: { form: "crystal", colour: 0x8f4fe0, glint: 0xd9c2ff },
  sapphire: { form: "crystal", colour: 0x4a5ce8, glint: 0xc2caff },
  peridot: { form: "crystal", colour: 0xa6c832, glint: 0xeaf5bc },
  rubellite: { form: "crystal", colour: 0xc24fd0, glint: 0xf4c6fa },
};

/** Which mineral each rock holds: decoration that says nothing about its task. */
export class Minerals {
  /** The mineral of the rock with this id, the same on every load. Gold comes up twice as often as any other. */
  static of(rock: string): Mineral {
    const turn = PlanetDesigns.hash(`${rock}:mineral`) % (MINERALS.length + 1);
    return MINERALS[turn] ?? "gold";
  }

  /** How the ore in the rock with this id looks. */
  static look(rock: string): MineralLook {
    return MINERAL_LOOKS[Minerals.of(rock)];
  }
}
