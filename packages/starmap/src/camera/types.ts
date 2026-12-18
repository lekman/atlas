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

/**
 * What the reader's fingers, mouse or wheel ask of the 3D view in one step: radians of
 * tilt (positive raises the camera above the plane), radians of orbit
 * around what it looks at, and a factor on its distance (below 1 is nearer).
 */
export interface CameraNudge {
  tilt: number;
  orbit: number;
  zoom: number;
}

/** One finger, or the mouse or pen, on the canvas, in CSS pixels from its top left. */
export interface TouchPoint {
  x: number;
  y: number;
}

/**
 * Two-finger gestures. A drag across the canvas's shorter side turns the
 * view by `turn` radians. A pinch, a sideways drag and an up-and-down drag
 * each stay still until they have moved `deadZone` pixels since the
 * fingers landed, and, over the last few frames, at least `moving` pixels
 * and `share` of whichever other part moved most. So a pinch does not tilt
 * the view by accident, nor a drag zoom it. Each frame keeps `memory` of
 * the frames before it, so the last few frames weigh most.
 */
export const TOUCH = {
  turn: Math.PI,
  deadZone: 12,
  share: 0.5,
  moving: 1,
  memory: 0.75,
} as const;

/**
 * One pointer dragged across the canvas: a mouse or pen with its main
 * button, or one finger. It turns the view at the rate of a two-finger
 * drag (`TOUCH.turn`), once it has moved `deadZone` pixels since it went
 * down, so a press that does not move asks nothing.
 */
export const DRAG = {
  deadZone: 4,
} as const;

/**
 * One turn of the wheel as the browser reports it: how far down it
 * scrolled, in the unit `deltaMode` names (0 pixels, 1 lines, 2 pages),
 * and whether the Control key was held, as it is for a trackpad pinch.
 */
export interface WheelTurn {
  deltaY: number;
  deltaMode: number;
  ctrlKey: boolean;
}

/**
 * The mouse wheel, and a trackpad pinch, which the browser sends as a
 * wheel event with the Control key held. Each pixel of scroll changes the
 * camera's distance by a factor of e to the power `pixel`, and each pixel
 * of pinch by e to the power `pinch`. A line counts as `line` pixels and a
 * page as `page`. One event moves the distance by e to the power `most`
 * at most, so a fast wheel does not jump.
 */
export const WHEEL = {
  pixel: 0.002,
  pinch: 0.01,
  line: 16,
  page: 800,
  most: 0.5,
} as const;

/**
 * How far the reader may move the 3D view from a shot's own framing: the
 * camera's angle above the plane, from `low` to `high` degrees, so it never
 * goes under the plane or over the top; and its distance, from `near` to
 * `far` times the shot's own, never nearer than `floor` units, so the near
 * plane does not cut through a carrier's hull, about 2.4 units long.
 */
export const ADJUST = {
  low: 4,
  high: 80,
  near: 0.4,
  far: 4,
  floor: 2.5,
} as const;
