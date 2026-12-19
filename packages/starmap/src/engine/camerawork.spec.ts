// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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
  describe("held by the reader", () => {
    const auto = Settings.defaults();
    const free = { ...auto, camera: "free" } as const;
    const shot = (subject: string) => (): Shot => ({
      kind: "ship-working",
      subject,
      systems: [],
    });

    /** A camera on the director's shot of `a`, moved by the reader, as the camera goes free. */
    const held = () => {
      const camerawork = new Camerawork();
      camerawork.pose(0, 1, false, stage, auto, shot(a!));
      camerawork.nudge({ tilt: 0.2, orbit: 0.4, zoom: 0.7 });
      const moved = camerawork.pose(1, 1, false, stage, auto, shot(a!));
      return { camerawork, moved };
    };

    it("stays where the reader put it when the director's next shot is due, and asks no shot", () => {
      const { camerawork, moved } = held();
      let asked = 0;
      const next = () => {
        asked++;
        return shot(b!)();
      };
      expect(camerawork.pose(1, 1, false, stage, free, next)).toEqual(moved);
      expect(camerawork.pose(40, 1, false, stage, free, next)).toEqual(moved);
      expect(asked).toBe(0);
    });

    it("keeps turning, tilting and zooming around the held view", () => {
      const { camerawork, moved } = held();
      camerawork.pose(1, 1, false, stage, free, shot(b!));
      camerawork.nudge({ tilt: 0, orbit: 0.3, zoom: 0.5 });
      const turned = camerawork.pose(2, 1, false, stage, free, shot(b!));
      expect(turned.target).toEqual(moved.target);
      expect(turned.position).not.toEqual(moved.position);
      expect(camerawork.adjustment.zoom).toBe(0.5);
      expect(camerawork.pose(9, 1, false, stage, free, shot(b!))).toEqual(
        turned,
      );
    });

    it("hands back to the director when the camera is auto again, blending from the held view", () => {
      const { camerawork, moved } = held();
      camerawork.pose(1, 1, false, stage, free, shot(b!));
      const start = camerawork.pose(5, 1, false, stage, auto, shot(a!));
      expect(start).toEqual(moved);
      expect(camerawork.adjustment).toEqual({ tilt: 0, orbit: 0, zoom: 1 });
      const later = camerawork.pose(30, 1, false, stage, auto, shot(a!));
      expect(later.position).not.toEqual(moved.position);
    });

    it("follows the director on a free camera nobody moved, as after a reload", () => {
      let asked = 0;
      const camerawork = new Camerawork();
      const next = () => {
        asked++;
        return shot(a!)();
      };
      camerawork.pose(0, 1, true, stage, free, next);
      camerawork.pose(10, 1, true, stage, free, next);
      expect(asked).toBe(2);
    });

    it("lets the director frame another scope, and holds no more until the reader moves again", () => {
      const { camerawork, moved } = held();
      camerawork.pose(1, 1, false, stage, free, shot(b!));
      let asked = 0;
      const elsewhere = { ...free, scope: "halcyon" };
      const next = () => {
        asked++;
        return shot(b!)();
      };
      const start = camerawork.pose(2, 1, false, stage, elsewhere, next);
      expect(start).toEqual(moved);
      const later = camerawork.pose(30, 1, false, stage, elsewhere, next);
      expect(later.position).not.toEqual(moved.position);
      expect(asked).toBe(2);
    });

    it("ends the hold in Chart view, so 3D view after it follows the director", () => {
      const { camerawork, moved } = held();
      camerawork.pose(1, 1, false, stage, free, shot(b!));
      const chart = { ...free, view: "chart" } as const;
      camerawork.pose(2, 1, true, stage, chart, shot(b!));
      const back = camerawork.pose(3, 1, true, stage, free, shot(b!));
      expect(back).not.toEqual(moved);
      expect(back).toEqual(
        new Camerawork().pose(3, 1, true, stage, auto, shot(b!)),
      );
    });
  });
});
