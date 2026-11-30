import type { DetailLevel, Galaxy, SceneFrame, Vector } from "@atlas/starmap";
import type { Scene, StatusPalette } from "@atlas/starmap-scene";
import {
  PerspectiveCamera,
  Raycaster,
  Scene as ThreeWorld,
  Vector2,
  Vector3,
} from "three";

import { Beams } from "./beams";
import { Disposal } from "./disposal";
import { Bodies } from "./bodies";
import type { Pipeline } from "./pipeline";
import { Rocks } from "./rocks";
import { Ships } from "./ships";
import { Starfield } from "./starfield";

/** Bloom in 3D view, and in the calmer Chart view. */
const BLOOM = { "3d": 0.85, chart: 0.45 } as const;

/**
 * The Star Map drawn with three.js. The app makes one with its canvas's
 * pipeline; everything it draws comes from the frames the engine hands it.
 */
export class ThreeScene implements Scene {
  private readonly world = new ThreeWorld();
  private readonly camera = new PerspectiveCamera(50, 1, 0.5, 60_000);
  private readonly bodies = new Bodies();
  private readonly ships = new Ships();
  private readonly rocks = new Rocks();
  private readonly beams = new Beams();
  private galaxy: Galaxy | null = null;
  private size = { width: 1, height: 1, pixelRatio: 1 };
  private detail = { segments: 64, textureWidth: 512 };
  private cap = 1.5;
  private readonly pipeline: Pipeline;

  /** `pipeline` makes the drawing pipeline for this world and camera; tests pass one that draws nothing. */
  constructor(
    pipeline: (world: ThreeWorld, camera: PerspectiveCamera) => Pipeline,
  ) {
    this.world.add(
      Starfield.build(4000, 26_000),
      this.bodies.group,
      this.rocks.group,
      this.ships.group,
      this.beams.group,
    );
    this.pipeline = pipeline(this.world, this.camera);
  }

  setGalaxy(galaxy: Galaxy): void {
    this.galaxy = galaxy;
    this.bodies.build(galaxy, this.detail);
  }

  setPalette(palette: StatusPalette): void {
    this.ships.setPalette(palette);
  }

  setDetail(level: DetailLevel): void {
    this.detail = {
      segments: level.segments,
      textureWidth: level.textureWidth,
    };
    this.cap = level.pixelRatio;
    if (this.galaxy) this.bodies.build(this.galaxy, this.detail);
    this.resize(this.size.width, this.size.height, this.size.pixelRatio);
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.size = { width, height, pixelRatio };
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.pipeline.resize(width, height, Math.min(pixelRatio, this.cap));
  }

  draw(frame: SceneFrame): void {
    this.camera.position.set(...frame.camera.position);
    this.camera.lookAt(...frame.camera.target);
    if (this.camera.fov !== frame.camera.fov) {
      this.camera.fov = frame.camera.fov;
      this.camera.updateProjectionMatrix();
    }
    this.bodies.update(frame.planets, frame.reducedMotion ? 0 : frame.time);
    this.rocks.update(
      frame.tasks,
      frame.reducedMotion ? 0 : frame.time,
      frame.reducedMotion,
    );
    this.ships.update(frame.ships, frame.time, frame.reducedMotion);
    this.beams.update(frame.beams, frame.camera.position);
    this.pipeline.render(BLOOM[frame.view]);
  }

  project(position: Vector): { x: number; y: number } | null {
    const point = new Vector3(...position).project(this.camera);
    if (
      point.z < -1 ||
      point.z > 1 ||
      Math.abs(point.x) > 1.1 ||
      Math.abs(point.y) > 1.1
    )
      return null;
    return {
      x: (point.x * 0.5 + 0.5) * this.size.width,
      y: (-point.y * 0.5 + 0.5) * this.size.height,
    };
  }

  pick(x: number, y: number): string | null {
    const ray = new Raycaster();
    ray.setFromCamera(
      new Vector2(
        (x / this.size.width) * 2 - 1,
        -(y / this.size.height) * 2 + 1,
      ),
      this.camera,
    );
    ray.params.Mesh = { threshold: 2 } as never;
    return (
      ray.intersectObjects(this.ships.hulls(), true)[0]?.object.name ?? null
    );
  }

  dispose(): void {
    this.pipeline.dispose();
    Disposal.free(this.world);
    this.world.clear();
  }
}
