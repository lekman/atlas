import {
  ACESFilmicToneMapping,
  type Camera,
  type Scene as ThreeWorld,
  Vector2,
  WebGLRenderer,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/** What draws the world to the screen: sized, rendered with bloom, and freed. */
export interface Pipeline {
  resize(width: number, height: number, pixelRatio: number): void;
  /** Draws a frame with bloom of this strength. */
  render(bloom: number): void;
  dispose(): void;
}

/**
 * The WebGL pipeline: ACES tone mapping at exposure 1.05, then bloom with
 * radius 0.55 and threshold 0.62, so only stars, lasers, beams and rings
 * glow and the starfield stays crisp.
 */
export class WebGlPipeline implements Pipeline {
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;

  constructor(canvas: HTMLCanvasElement, world: ThreeWorld, camera: Camera) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(world, camera));
    this.bloom = new UnrealBloomPass(new Vector2(256, 256), 0.85, 0.55, 0.62);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
  }

  render(bloom: number): void {
    this.bloom.strength = bloom;
    this.composer.render();
  }

  dispose(): void {
    this.composer.dispose();
    this.renderer.dispose();
  }
}
