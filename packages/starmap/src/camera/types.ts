import type { Vector } from "../types";

/** Where the camera is, what it looks at, and its field of view in degrees. */
export interface Pose {
  position: Vector;
  target: Vector;
  fov: number;
}

/** What the rig needs to know about the scene at this moment, from the fleet and the layout. */
export interface Stage {
  /** A ship's position, whether it is in transit, and the task it works, if any. */
  ship(
    id: string,
  ): { position: Vector; transit: boolean; task: Vector | null } | null;
  /** A planet's position and radius. */
  planet(id: string): { position: Vector; radius: number } | null;
  /** A star's position. */
  system(id: string): Vector | null;
  /** Every star's position, for the galaxy and Chart framing. */
  systems(): Vector[];
}

/** Field of view in 3D view and in Chart view. */
export const FOV = { view: 50, chart: 32 } as const;

/** Chart view: radians per second of spin, the framing radius around one system, and the elevation's middle and swing in degrees. */
export const CHART = {
  spin: 0.015,
  radius: 450,
  elevation: 40,
  swing: 10,
  margin: 1.06,
} as const;
