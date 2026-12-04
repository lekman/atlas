import type { DetailLevel, Galaxy, SceneFrame, Vector } from "@atlas/starmap";

import type { Scene, StatusPalette } from "./types";

/**
 * A renderer that draws nothing and remembers what it was asked, for tests
 * and for places with no screen. It picks the first ship of the last frame
 * at the origin, so a click can be tested too.
 */
export class NoopScene implements Scene {
  /** The calls made, in order, by name. */
  readonly calls: string[] = [];
  /** The last galaxy, detail, size and frame it was given. */
  galaxy: Galaxy | null = null;
  detail: DetailLevel | null = null;
  size: readonly [number, number, number] | null = null;
  frame: SceneFrame | null = null;

  setGalaxy(galaxy: Galaxy): void {
    this.calls.push("setGalaxy");
    this.galaxy = galaxy;
  }

  setPalette(_palette: StatusPalette): void {
    this.calls.push("setPalette");
  }

  setDetail(level: DetailLevel): void {
    this.calls.push("setDetail");
    this.detail = level;
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.calls.push("resize");
    this.size = [width, height, pixelRatio];
  }

  draw(frame: SceneFrame): void {
    this.calls.push("draw");
    this.frame = frame;
  }

  /** Every point shows at the top left. */
  project(_position: Vector): { x: number; y: number } | null {
    return { x: 0, y: 0 };
  }

  pick(x: number, y: number): string | null {
    return x === 0 && y === 0 ? (this.frame?.ships[0]?.id ?? null) : null;
  }

  dispose(): void {
    this.calls.push("dispose");
  }
}
