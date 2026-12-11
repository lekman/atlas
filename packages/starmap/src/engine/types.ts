import type { AgentStatus } from "@atlas/core";

import type { Pose } from "../camera";
import type { CaptionFrame } from "../captions";
import type { ShipKind, ShipMode } from "../fleet";
import type { MineralLook } from "../looks";
import type { View } from "../settings";
import type { Vector } from "../types";

/** A ship as the renderer draws it. */
export interface ShipDraw {
  id: string;
  name: string;
  /** The agent's own name, when the ship flies under another. */
  agentName?: string;
  systemId: string;
  position: Vector;
  mode: ShipMode;
  status: AgentStatus;
  /** The point on its rock its laser hits while it works, or null. */
  laser: Vector | null;
  /** The rock it mines while it works, or null. */
  rock: TaskDraw | null;
  /** Which way it faces, as a unit vector. */
  heading: Vector;
  /** How hard its engine burns, 0 to 1. */
  thrust: number;
  /** The kind of worker it is, which picks its hull. */
  kind: ShipKind;
}

/** A planet where it is on its orbit at this moment. */
export interface PlanetDraw {
  id: string;
  position: Vector;
}

/** A rock as the renderer draws it: a task's, or a loose one a ship mines. */
export interface TaskDraw {
  id: string;
  position: Vector;
  size: number;
  /** How its ore looks. */
  ore: MineralLook;
}

/** What a beam carries: a message between ships, or an event from an outside system. */
export type BeamKind = "message" | "outside";

/** One end of a beam: a ship, a task's rock or a system's star, found where it is each frame and raised by `lift` when one is given. */
export interface BeamEnd {
  kind: "ship" | "task" | "system";
  id: string;
  lift?: Vector;
}

/** A beam: its kind, its ends, seconds since it was sent, how visible the line is, and where its pulse is. */
export interface BeamDraw {
  kind: BeamKind;
  from: Vector;
  to: Vector;
  age: number;
  /** The line's opacity, 0 to 0.9: fades in over 0.8 s and out over the last 2. */
  opacity: number;
  /** How far the pulse has crossed, 0 to 1, and how bright it is. */
  pulse: number;
  pulseOpacity: number;
  /** How bright the packets that stream along it are, 0 to 1; 0 for no stream. */
  stream: number;
  /** Reduced motion: the packets hold their places. */
  still: boolean;
}

/**
 * How far from the camera each label still shows, in each view: 0 is
 * always, null is never. A task's label shows only close up, beside its
 * rock, so a cluster of tasks never fills the screen with text.
 */
export const LABEL_REACH: Readonly<
  Record<
    "system" | "planet" | "task" | "ship",
    Readonly<Record<"3d" | "chart", number | null>>
  >
> = {
  system: { "3d": 0, chart: 0 },
  planet: { "3d": 1500, chart: 9000 },
  task: { "3d": 40, chart: null },
  ship: { "3d": 260, chart: 20000 },
};
/** A label beside a body: its name, the real term under it, where it sits, and how visible it is. */
export interface LabelDraw {
  id: string;
  kind: keyof typeof LABEL_REACH;
  text: string;
  /** The themed noun and the real term, as "planet · workstream". */
  detail: string;
  position: Vector;
  /** 0 to 1: fades out over the last quarter of its reach. */
  opacity: number;
}

/** Everything the renderer draws for one moment. */
export interface SceneFrame {
  /** The moment this frame shows, in seconds, for pulses and other effects. */
  time: number;
  view: View;
  reducedMotion: boolean;
  camera: Pose;
  ships: ShipDraw[];
  planets: PlanetDraw[];
  tasks: TaskDraw[];
  beams: BeamDraw[];
  labels: LabelDraw[];
  caption: CaptionFrame | null;
}

/** An outside beam lives this many seconds; a beam's pulse crosses in the first four. */
export const BEAM_LIFE = 7;

/**
 * Outside beams: how many may be live at once, so a burst of merges does
 * not fill the sky, how high above its target one starts, and how far to
 * either side at most.
 */
export const OUTSIDE_BEAMS = { most: 3, height: 700, side: 500 } as const;
