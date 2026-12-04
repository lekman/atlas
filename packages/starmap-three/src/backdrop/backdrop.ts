import {
  Group,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from "three";

import { Seeded } from "../random";
import { Motes } from "./motes";
import { type BakedSky, SkyBake } from "./sky-bake";
import { SkyDome } from "./sky-dome";
import { SkyFrames } from "./sky-frame";
import { Starfield } from "./starfield";
import { type BackdropTier, BackdropTiers } from "./tiers";

/** The sky's seed: one fixed sky, so screenshots and story tests are stable. */
const SEED = 20_261_204;

/** What the backdrop needs to know about the canvas each frame. */
export interface BackdropView {
  /** The canvas height in CSS pixels. */
  height: number;
  /** Device pixels per CSS pixel, as the pipeline draws. */
  pixelRatio: number;
  reducedMotion: boolean;
}

/**
 * Deep space behind the Star Map. Adapted from Starfall's backdrop (MIT,
 * e01.ai): a nebula baked once into a cube and drawn by sampling it, an
 * environment map made from the cube, blackbody stars with a galactic
 * band, and dust motes around the camera. Starfall's sun, flare and
 * nebula sheets are left out.
 *
 * The bake waits for the first frame with a renderer, so the scene's
 * detail level is known by then and the sky is baked once. A new detail
 * level with a different cube size bakes again.
 */
export class Backdrop {
  /** The sky and the stars, which follow the camera so they stay at infinity. */
  readonly rig = new Group();
  /** The dust motes, which sit in the world and wrap around the camera. */
  readonly motes = new Motes(BackdropTiers.MOST.motes);
  private readonly frame = SkyFrames.make(new Seeded(SEED));
  private readonly dome = new SkyDome(this.frame);
  private readonly stars = new Starfield(this.frame, BackdropTiers.MOST.stars);
  private tier: BackdropTier = BackdropTiers.TABLE.medium;
  private baked: BakedSky | null = null;
  /** A cube size whose bake failed, so it is not tried again every frame. */
  private failed: number | null = null;

  constructor() {
    this.rig.add(this.dome.mesh, this.stars.points);
    this.setTier(this.tier);
  }

  /** Draws at a tier's cost; the cube is baked again at the next frame if its size changed. */
  setTier(tier: BackdropTier): void {
    this.tier = tier;
    this.stars.setCount(tier.stars);
    this.motes.setCount(tier.motes);
    this.dome.setDetail(tier.detail);
  }

  /**
   * Bakes the sky on `renderer` if it is not baked at the tier's size; does
   * nothing without a renderer. The sky is decoration, so a failed bake
   * never stops the map drawing: the last good sky stays, or none, and that
   * size is not tried again.
   */
  prepare(renderer: WebGLRenderer | null): void {
    const size = this.tier.cube;
    if (!renderer || this.baked?.size === size || this.failed === size) return;
    let next: BakedSky;
    try {
      next = SkyBake.run(renderer, size, this.frame);
    } catch {
      this.failed = size;
      return;
    }
    this.baked?.dispose();
    this.baked = next;
    this.dome.show(next.cube.texture);
  }

  /** Keeps the sky on the camera, inside its far plane, and the motes and stars sized for the canvas. Allocates nothing. */
  update(camera: PerspectiveCamera, view: BackdropView): void {
    this.rig.position.copy(camera.position);
    this.rig.scale.setScalar(camera.far * 0.5);
    this.stars.setPixelRatio(view.pixelRatio);
    this.motes.update(view.height * view.pixelRatio * 0.5, view.reducedMotion);
  }

  /** The environment map made from the baked sky, for lighting from the sky, or null before the bake. */
  get environment(): Texture | null {
    return this.baked?.environment.texture ?? null;
  }

  /** Frees the baked cube and environment map. The meshes go with the scene's own disposal. */
  dispose(): void {
    this.baked?.dispose();
    this.baked = null;
  }
}
