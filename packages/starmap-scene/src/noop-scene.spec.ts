import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";
import { Settings, StarMapEngine } from "@atlas/starmap";

import { NoopScene } from "./noop-scene";

describe("NoopScene", () => {
  it("takes a galaxy, a detail level, a size and frames, and remembers them", () => {
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    const scene = new NoopScene();
    scene.setGalaxy(engine.galaxy);
    scene.setDetail({ pixelRatio: 2, textureWidth: 1024, segments: 128 });
    scene.resize(800, 600, 2);
    scene.draw(engine.frame(0, 800 / 600, false));
    scene.dispose();
    expect(scene.calls).toEqual([
      "setGalaxy",
      "setDetail",
      "resize",
      "draw",
      "dispose",
    ]);
    expect(scene.size).toEqual([800, 600, 2]);
    expect(scene.pick(0, 0)).toBe(scene.frame!.ships[0]!.id);
    expect(scene.pick(5, 5)).toBeNull();
  });
});
