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

/** A task's rock as the renderer draws it. */
export interface TaskDraw {
  id: string;
  position: Vector;
  size: number;
}

/** A tight beam: its ends, and seconds since it was sent. */
export interface BeamDraw {
  from: Vector;
  to: Vector;
  age: number;
}

/** Everything the renderer draws for one moment. */
export interface SceneFrame {
  view: View;
  reducedMotion: boolean;
  camera: Pose;
  ships: ShipDraw[];
  tasks: TaskDraw[];
  beams: BeamDraw[];
  caption: CaptionFrame | null;
}

/** A beam lives this many seconds; its pulse crosses in the first four. */
export const BEAM_LIFE = 7;
