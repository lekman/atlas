import type { Design } from "../types";

/** The two views: 3D, which flies to the action, and Chart, calm and seen from above. */
export type View = "3d" | "chart";

/** Who moves the camera: the director, the reader, or a pin on one ship. */
export type CameraMode = "auto" | "free" | "pinned";

/** How much the renderer draws. */
export type Detail = "low" | "medium" | "high";

/** How many hours a beam may wait before the Beams panel leaves it out; null for never. */
export type BeamAge = 6 | 24 | null;

/** The choices for how old a beam may get, as Settings and the Beams menu offer them. */
export const BEAM_AGES: readonly BeamAge[] = [6, 24, null];

/** How many minutes a message between two agents stays on the map as a tight beam. */
export type MessageBeamMinutes = 2 | 5 | 15;

/** The choices for how long a message beam stays, as Settings offers them. */
export const MESSAGE_BEAM_MINUTES: readonly MessageBeamMinutes[] = [2, 5, 15];

/** The three panels, each of which can collapse into a pill. */
export type Panel = "roster" | "controls" | "log";

/** The XP window: as the map's size says (collapsed on a small map), or as the reader last left it. */
export type StatsWindow = "auto" | "open" | "collapsed";

/** What the reader chose, kept on the device. */
export interface StarMapSettings {
  view: View;
  camera: CameraMode;
  /** The ship the camera follows when pinned. */
  pinned: string | null;
  /** The one system the camera stays in, or null for the whole galaxy. */
  scope: string | null;
  detail: Detail;
  /** From 0.2 to 1.0; 1.0 is the fastest the owner approved. */
  pace: number;
  /** Panels collapsed into their pill. */
  collapsed: Panel[];
  /** Designs fixed by planet name. */
  designs: Record<string, Design>;
  /** Agents drawn as the carrier, the largest hull, by agent id: the commander that hands work to the others. */
  carrierAgents: string[];
  /** The Fleet panel shows its ships under a heading for each status. */
  groupByStatus: boolean;
  /** The Fleet panel leaves idle ships out; the map still draws them. */
  hideIdle: boolean;
  /** Open comms in the Beams panel: the oldest beam opens by itself, and the next after each answer. */
  openComms: boolean;
  /** The stats cards on the map: the reader's level and streak, and the system's tally when one is in scope. */
  showStats: boolean;
  /** Whether the XP window at the bottom right is open, collapsed to its level pill, or left to the map's size. */
  statsWindow: StatsWindow;
  /** Beams that waited longer than this many hours leave the Beams panel; null keeps them. Nothing changes at their source. */
  clearBeamsAfter: BeamAge;
  /** How many minutes a message between two agents stays drawn; it drops sooner when either ship jumps to another client. */
  messageBeamMinutes: MessageBeamMinutes;
  /** Beams the reader cleared from the panel by hand, by `BeamClearing.id`. */
  clearedBeams: string[];
}

/** What one detail level costs the renderer: pixel ratio cap, planet texture width, sphere segments. */
export interface DetailLevel {
  pixelRatio: number;
  textureWidth: number;
  segments: number;
}

/** What each detail level costs the renderer: pixel ratio cap, planet texture width, sphere segments. */
export const DETAIL_LEVELS: Readonly<
  Record<Detail, { pixelRatio: number; textureWidth: number; segments: number }>
> = {
  low: { pixelRatio: 1, textureWidth: 256, segments: 32 },
  medium: { pixelRatio: 1.5, textureWidth: 512, segments: 64 },
  high: { pixelRatio: 2, textureWidth: 1024, segments: 128 },
};

/** The slowest and fastest pace. */
export const PACE: readonly [number, number] = [0.2, 1];
