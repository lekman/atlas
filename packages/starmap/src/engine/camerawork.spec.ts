import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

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
});
