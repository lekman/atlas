import { z } from "zod/v4";

import { PACE, type Panel, type StarMapSettings } from "./types";
import { DESIGNS } from "../types";

/** The four panels, in their corners clockwise from the top left. */
export const PANELS: readonly Panel[] = ["roster", "controls", "legend", "log"];

/** The settings a new reader starts with. */
const DEFAULTS: StarMapSettings = {
  view: "3d",
  camera: "auto",
  pinned: null,
  scope: null,
  detail: "medium",
  pace: 1,
  collapsed: [],
  designs: {},
  carrierAgents: [],
  groupByStatus: false,
  hideIdle: false,
  openComms: false,
  showStats: true,
  clearBeamsAfter: 24,
  messageBeamMinutes: 5,
  clearedBeams: [],
};

const fields = {
  view: z.enum(["3d", "chart"]),
  camera: z.enum(["auto", "free", "pinned"]),
  pinned: z.string().nullable(),
  scope: z.string().nullable(),
  detail: z.enum(["low", "medium", "high"]),
  pace: z.number().min(PACE[0]).max(PACE[1]),
  collapsed: z.array(z.enum(PANELS as [Panel, ...Panel[]])),
  designs: z.record(z.string(), z.enum(DESIGNS)),
  carrierAgents: z.array(z.string().max(200)).max(50),
  groupByStatus: z.boolean(),
  hideIdle: z.boolean(),
  openComms: z.boolean(),
  showStats: z.boolean(),
  clearBeamsAfter: z.union([z.literal(6), z.literal(24), z.null()]),
  messageBeamMinutes: z.union([z.literal(2), z.literal(5), z.literal(15)]),
  clearedBeams: z.array(z.string().max(200)).max(500),
};

/**
 * Reads and repairs saved settings. Storage can hold anything, an older
 * shape or nothing at all, so each field falls back to its default on its
 * own, and reading never throws.
 */
export class Settings {
  /** The defaults, as a fresh copy. */
  static defaults(): StarMapSettings {
    return structuredClone(DEFAULTS);
  }

  /**
   * Saved settings, field by field, with defaults for anything missing or
   * wrong. A pin with no ship, and a held camera, whose view is not kept,
   * open on auto.
   */
  static parse(saved: unknown): StarMapSettings {
    const source =
      typeof saved === "object" && saved !== null
        ? (saved as Record<string, unknown>)
        : {};
    const out = Settings.defaults() as unknown as Record<string, unknown>;
    for (const [key, schema] of Object.entries(fields)) {
      const read = schema.safeParse(source[key]);
      if (read.success) out[key] = read.data;
    }
    const settings = out as unknown as StarMapSettings;
    if (settings.camera === "free") settings.camera = "auto";
    if (settings.camera === "pinned" && !settings.pinned)
      settings.camera = "auto";
    return settings;
  }

  /** The pace, held between the slowest and the fastest. */
  static pace(value: number): number {
    return Math.min(
      PACE[1],
      Math.max(PACE[0], Number.isFinite(value) ? value : 1),
    );
  }
}
