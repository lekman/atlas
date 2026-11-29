import type {
  Detail,
  Galaxy,
  SceneFrame,
  StarMapSettings,
} from "@atlas/starmap";

/**
 * What a renderer does: draws the galaxy it is given, one frame at a time,
 * at a size and detail level, and says what is under a point on screen.
 * The app chooses the renderer at start-up; the rules never see it.
 */
export interface Scene {
  /** Builds the bodies for a galaxy: stars, planets, belts and rocks. */
  setGalaxy(galaxy: Galaxy): void;
  /** Rebuilds what the detail level changes: pixel ratio, textures and segments. */
  setDetail(detail: Detail): void;
  /** Fits the drawing to a size in CSS pixels and a device pixel ratio. */
  resize(width: number, height: number, pixelRatio: number): void;
  /** Draws one frame. */
  draw(frame: SceneFrame): void;
  /** The ship under a point in CSS pixels, or null. */
  pick(x: number, y: number): string | null;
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
