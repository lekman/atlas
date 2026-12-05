import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import type { Shot } from "../director";
import { Fleet } from "../fleet";
import { GalaxyLayout } from "../layout";
import { Settings } from "../settings";
import { Camerawork } from "./camerawork";
import { Stages } from "./stage";

const galaxy = GalaxyLayout.build(sampleDataset);
const fleet = Fleet.fromDataset(sampleDataset, galaxy);
const stage = Stages.stage(fleet, galaxy, 0, false);
const [a, b] = [...fleet.ships.keys()];

describe("Camerawork", () => {
  it("blends from the last pose when the shot changes, and arrives", () => {
    const camerawork = new Camerawork();
    const settings = Settings.defaults();
    const first = camerawork.pose(0, 1, false, stage, settings, () => ({
      kind: "ship-working",
      subject: a!,
      systems: [],
    }));
    const start = camerawork.pose(10, 1, false, stage, settings, () => ({
      kind: "ship-working",
      subject: b!,
      systems: [],
    }));
    expect(start.position).toEqual(first.position);
    const later = camerawork.pose(19, 1, false, stage, settings, () => ({
      kind: "ship-working",
      subject: b!,
      systems: [],
    }));
    expect(later.position).not.toEqual(first.position);
  });

  it("jumps without blending under reduced motion", () => {
    const camerawork = new Camerawork();
    const settings = Settings.defaults();
    camerawork.pose(0, 1, true, stage, settings, () => ({
      kind: "ship-working",
      subject: a!,
      systems: [],
    }));
    const jumped = camerawork.pose(1, 1, true, stage, settings, () => ({
      kind: "ship-working",
      subject: b!,
      systems: [],
    }));
    const fresh = new Camerawork().pose(1, 1, true, stage, settings, () => ({
      kind: "ship-working",
      subject: b!,
      systems: [],
    }));
    expect(jumped).toEqual(fresh);
  });

  it("falls back to the Chart framing with nothing to show", () => {
    const pose = new Camerawork().pose(
      0,
      1,
      false,
      stage,
      Settings.defaults(),
      () => null,
    );
    expect(pose.fov).toBe(32);
  });

  it("keeps the reader's adjustment while it follows a pinned ship, around the same target", () => {
    const camerawork = new Camerawork();
    const pinned = {
      ...Settings.defaults(),
      camera: "pinned",
      pinned: a!,
    } as const;
    const own = camerawork.pose(0, 1, true, stage, pinned, () => null);
    camerawork.nudge({ tilt: 0.3, orbit: 0.5, zoom: 0.6 });
    const moved = camerawork.pose(1, 1, true, stage, pinned, () => null);
    expect(moved.target).toEqual(own.target);
    expect(moved.position).not.toEqual(own.position);
    camerawork.pose(30, 1, true, stage, pinned, () => null);
    const { tilt, orbit, zoom } = camerawork.adjustment;
    expect([tilt, orbit, zoom].map((n) => n.toFixed(9))).toEqual(
      [0.3, 0.5, 0.6].map((n) => n.toFixed(9)),
    );
  });

  it("starts again from the shot's own framing when the camera flies to another target", () => {
    const camerawork = new Camerawork();
    const settings = Settings.defaults();
    const shot = (subject: string) => (): Shot => ({
      kind: "ship-working",
      subject,
      systems: [],
    });
    camerawork.pose(0, 1, true, stage, settings, shot(a!));
    camerawork.nudge({ tilt: 0.3, orbit: 0.5, zoom: 0.6 });
    const next = camerawork.pose(1, 1, true, stage, settings, shot(b!));
    expect(camerawork.adjustment).toEqual({ tilt: 0, orbit: 0, zoom: 1 });
    expect(next).toEqual(
      new Camerawork().pose(1, 1, true, stage, settings, shot(b!)),
    );
  });

  it("ignores the reader's fingers in Chart view", () => {
    const camerawork = new Camerawork();
    const chart = { ...Settings.defaults(), view: "chart" } as const;
    const before = camerawork.pose(0, 1, true, stage, chart, () => null);
    camerawork.nudge({ tilt: 0.3, orbit: 0.5, zoom: 0.6 });
    expect(camerawork.pose(0, 1, true, stage, chart, () => null)).toEqual(
      before,
    );
  });
});
