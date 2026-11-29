import type { AgentStatus } from "@atlas/core";
import type {
  DetailLevel,
  Galaxy,
  SceneFrame,
  StarMapSettings,
  Vector,
} from "@atlas/starmap";

/** The status colours the view hands the renderer, from the world's palette, as CSS colours. */
export type StatusPalette = Readonly<Record<AgentStatus, string>>;

/**
 * What a renderer does: draws the galaxy it is given, one frame at a time,
 * at a size and detail level, and says what is under a point on screen.
 * The app chooses the renderer at start-up; the rules never see it.
 */
export interface Scene {
  /** Builds the bodies for a galaxy: stars, planets, belts and rocks. */
  setGalaxy(galaxy: Galaxy): void;
  /** The status colours to draw ships and rings in. */
  setPalette(palette: StatusPalette): void;
  /** Rebuilds what the detail level changes: pixel ratio, textures and segments. */
  setDetail(level: DetailLevel): void;
  /** Fits the drawing to a size in CSS pixels and a device pixel ratio. */
  resize(width: number, height: number, pixelRatio: number): void;
  /** Draws one frame. */
  draw(frame: SceneFrame): void;
  /** The ship under a point in CSS pixels, or null. */
  pick(x: number, y: number): string | null;
  /** Where a point in the world shows on the canvas, in pixels from its top left, or null when it is off screen or behind the camera. */
  project(position: Vector): { x: number; y: number } | null;
  /** Frees everything the renderer holds. */
  dispose(): void;
}

/** Where the reader's settings are kept between visits. */
export interface SettingsStore {
  /** What was kept, or null; it may be any shape, so read it with Settings.parse. */
  load(): unknown;
  /** Keeps the settings; a store that cannot keep them says nothing. */
  save(settings: StarMapSettings): void;
}
