// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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

  it("changes in place for a new reading: a rock grows in, a ship flies to it", () => {
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    const [first, ...rest] = sampleDataset.items;
    const added = { ...first!, id: "drill-notes", title: "Write up the drill" };
    const next = {
      ...sampleDataset,
      items: [first!, ...rest, added],
      agents: sampleDataset.agents.map((a) =>
        a.id === "portal" ? { ...a, workingOn: ["drill-notes"] } : a,
      ),
    };
    engine.frame(30, 1, false);
    expect(engine.update(next, [], 30)).toBe(true);
    const frame = engine.frame(30.2, 1, false);
    const rock = frame.tasks.find((t) => t.id === "drill-notes")!;
    expect(rock.size).toBeLessThan(
      engine.galaxy.tasks.find((t) => t.id === "drill-notes")!.size,
    );
    expect(frame.ships.find((s) => s.id === "portal")!.mode).toBe("transit");
    expect(frame.labels.every((l) => Number.isFinite(l.opacity))).toBe(true);
  });

  it("draws an outside event as a beam onto its client's star, with no caption and the camera left where it was", () => {
    const quiet = new StarMapEngine(sampleDataset, Settings.defaults());
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    engine.apply(
      {
        type: "signal",
        source: "github",
        key: "github:halcyon-labs/portal:pr:12:merged",
        kind: "pr",
        event: "merged",
        repository: "halcyon-labs/portal",
        number: 12,
        client: "halcyon",
        url: "https://example.com/pull/12",
        recordIds: [],
        at: "2026-11-30T12:00:00Z",
        text: "Pull request 12: merged",
      },
      0,
    );
    const frame = engine.frame(1, 1, false);
    const star = engine.galaxy.systems.find((s) => s.id === "halcyon")!;
    expect(frame.beams).toHaveLength(1);
    expect(frame.beams[0]).toMatchObject({
      kind: "outside",
      to: star.position,
    });
    expect(frame.beams[0]!.from[1]).toBeGreaterThan(star.position[1]);
    expect(frame.caption).toBeNull();
    expect(frame.camera).toEqual(quiet.frame(1, 1, false).camera);
  });

  it("says false and changes nothing when a client changes", () => {
    const engine = new StarMapEngine(sampleDataset, Settings.defaults());
    const renamed = {
      ...sampleDataset,
      clients: sampleDataset.clients.map((c, i) =>
        i ? c : { ...c, name: "Renamed" },
      ),
      items: [],
    };
    const tasks = engine.galaxy.tasks.length;
    expect(engine.update(renamed, [], 30)).toBe(false);
    expect(engine.galaxy.tasks).toHaveLength(tasks);
  });
});
