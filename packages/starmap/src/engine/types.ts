import type { AgentStatus } from "@atlas/core";

import type { Pose } from "../camera";
import type { CaptionFrame } from "../captions";
import type { ShipMode } from "../fleet";
import type { View } from "../settings";
import type { Vector } from "../types";

/** A ship as the renderer draws it. */
export interface ShipDraw {
  id: string;
  name: string;
  systemId: string;
  position: Vector;
  mode: ShipMode;
  status: AgentStatus;
  /** The point its laser hits while it works, or null. */
  laser: Vector | null;
}

/** A planet where it is on its orbit at this moment. */
export interface PlanetDraw {
  id: string;
  position: Vector;
}

/** A task's rock as the renderer draws it. */
export interface TaskDraw {
  id: string;
  position: Vector;
  size: number;
}

/** A tight beam: its ends, seconds since it was sent, how visible the line is, and where its pulse is. */
export interface BeamDraw {
  from: Vector;
  to: Vector;
  age: number;
  /** The line's opacity, 0 to 0.9: fades in over 0.8 s and out over the last 2. */
  opacity: number;
  /** How far the pulse has crossed, 0 to 1, and how bright it is. */
  pulse: number;
  pulseOpacity: number;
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
  caption: CaptionFrame | null;
}

/** A beam lives this many seconds; its pulse crosses in the first four. */
export const BEAM_LIFE = 7;
