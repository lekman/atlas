// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";
import { Settings, StarMapEngine } from "@atlas/starmap";

import type { Pipeline } from "./pipeline";
import { ThreeScene } from "./three-scene";

const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;

/** A pipeline that draws nothing and remembers the bloom it was asked for. */
class Recorder implements Pipeline {
  readonly bloom: number[] = [];
  size: number[] = [];
  disposed = false;
  resize(width: number, height: number, pixelRatio: number) {
    this.size = [width, height, pixelRatio];
  }
  render(bloom: number) {
    this.bloom.push(bloom);
  }
  renderer() {
    return null;
  }
  dispose() {
    this.disposed = true;
  }
}

describe("ThreeScene", () => {
  it("draws the engine's frames, with stronger bloom in 3D than in Chart view", () => {
    const recorder = new Recorder();
    const scene = new ThreeScene(() => recorder);
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    scene.setGalaxy(engine.galaxy);
    scene.setPalette(palette);
    scene.setDetail({ pixelRatio: 1, textureWidth: 256, segments: 32 });
    scene.resize(800, 600, 3);
    expect(recorder.size).toEqual([800, 600, 1]);
    scene.draw(engine.frame(0, 800 / 600, false));
    engine.settings = { ...engine.settings, view: "chart" };
    scene.draw(engine.frame(1, 800 / 600, false));
    expect(recorder.bloom).toEqual([0.85, 0.45]);
    // Without a WebGL renderer the sky is never baked, so there is no environment map.
    expect(scene.environment()).toBeNull();
    let freed = 0;
    scene["world"].traverse(
      (o) =>
        void (
          o as {
            geometry?: { addEventListener(t: string, f: () => void): void };
          }
        ).geometry?.addEventListener("dispose", () => void freed++),
    );
    scene.dispose();
    expect(recorder.disposed).toBe(true);
    expect(freed).toBeGreaterThan(0);
  });

  it("holds planets still under reduced motion", () => {
    const scene = new ThreeScene(() => new Recorder());
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    scene.setGalaxy(engine.galaxy);
    const turns = () => {
      let sum = 0;
      scene["bodies"].group.traverse((o) => void (sum += o.rotation.y));
      return sum;
    };
    scene.draw(engine.frame(1, 1, true));
    const before = turns();
    scene.draw(engine.frame(200, 1, true));
    expect(turns()).toBe(before);
  });
});
