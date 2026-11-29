import type { Detail, Galaxy, SceneFrame } from "@atlas/starmap";

import type { Scene } from "./types";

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
  detail: Detail | null = null;
  size: readonly [number, number, number] | null = null;
  frame: SceneFrame | null = null;

  setGalaxy(galaxy: Galaxy): void {
    this.calls.push("setGalaxy");
    this.galaxy = galaxy;
  }

  setDetail(detail: Detail): void {
    this.calls.push("setDetail");
    this.detail = detail;
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.calls.push("resize");
    this.size = [width, height, pixelRatio];
  }

  draw(frame: SceneFrame): void {
    this.calls.push("draw");
    this.frame = frame;
  }

  pick(x: number, y: number): string | null {
    return x === 0 && y === 0 ? (this.frame?.ships[0]?.id ?? null) : null;
  }

  dispose(): void {
    this.calls.push("dispose");
  }
}
