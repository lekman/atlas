import { describe, expect, it } from "bun:test";

import { sampleDataset, sampleScript } from "@atlas/fixtures";

import { Settings } from "../settings";
import { StarMapEngine } from "./engine";

const finite = (v: readonly number[]) => v.every(Number.isFinite);

describe("StarMapEngine", () => {
  it("plays the scripted day frame by frame, every position finite", () => {
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    let now = 0;
    let beams = 0;
    let captions = 0;
    for (const step of sampleScript) {
      if (step.type !== "reset") engine.apply(step, now);
      for (let i = 0; i < 10; i++, now += 1) {
        const frame = engine.frame(now, 16 / 9, false);
        expect(finite(frame.camera.position)).toBe(true);
        expect(frame.ships.every((s) => finite(s.position))).toBe(true);
        beams = Math.max(beams, frame.beams.length);
        if (frame.caption) captions++;
      }
    }
    expect(beams).toBeGreaterThan(0);
    expect(captions).toBeGreaterThan(0);
  });

  it("holds everything still under reduced motion, a second apart", () => {
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    const a = engine.frame(100, 1, true);
    const b = engine.frame(101, 1, true);
    expect(b.ships.map((s) => s.position)).toEqual(
      a.ships.map((s) => s.position),
    );
    expect(b.tasks).toEqual(a.tasks);
    expect(b.camera).toEqual(a.camera);
  });

  it("frames the Chart view from above with its own field of view", () => {
    const engine = new StarMapEngine(sampleDataset, {
      ...Settings.defaults(),
      view: "chart",
    });
    const frame = engine.frame(10, 16 / 9, false);
    expect(frame.view).toBe("chart");
    expect(frame.camera.fov).toBe(32);
    expect(frame.camera.position[1]).toBeGreaterThan(frame.camera.target[1]);
  });

  it("follows a pinned ship", () => {
    const ship = sampleDataset.agents[0]!;
    const engine = new StarMapEngine(sampleDataset, {
      ...Settings.defaults(),
      camera: "pinned",
      pinned: ship.id,
    });
    engine.frame(0, 1, false);
    const frame = engine.frame(20, 1, false);
    const at = frame.ships.find((s) => s.id === ship.id)!.position;
    const d = Math.hypot(...frame.camera.position.map((c, i) => c - at[i]!));
    expect(d).toBeLessThan(40);
  });

  it("lets queued shots expire in the Chart view, which never takes one", () => {
    const engine = new StarMapEngine(sampleDataset, {
      ...Settings.defaults(),
      view: "chart",
    });
    const [a, b] = sampleDataset.agents;
    for (let i = 0; i < 50; i++)
      engine.apply(
        { type: "agent-message", from: a!.id, to: b!.id, text: "x" },
        i * 0.1,
      );
    engine.frame(5, 1, false);
    expect(engine["director"].waiting).toBeGreaterThan(0);
    engine.frame(60, 1, false);
    expect(engine["director"].waiting).toBe(0);
  });
});
