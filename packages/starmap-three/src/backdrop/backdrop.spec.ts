import { describe, expect, it } from "bun:test";
import { PerspectiveCamera } from "three";

import { Backdrop } from "./backdrop";
import { BackdropTiers } from "./tiers";

const view = { height: 400, pixelRatio: 2, reducedMotion: false };

describe("Backdrop", () => {
  it("draws nothing of the sky and has no environment map until a renderer bakes it", () => {
    const backdrop = new Backdrop();
    backdrop.prepare(null);
    expect(backdrop.environment).toBeNull();
    const [dome, stars] = backdrop.rig.children;
    expect(dome!.visible).toBe(false);
    expect(stars!.visible).toBe(true);
  });

  it("keeps the sky and stars on the camera, inside its far plane", () => {
    const backdrop = new Backdrop();
    const camera = new PerspectiveCamera(50, 1, 0.5, 60_000);
    camera.position.set(100, 200, -300);
    backdrop.update(camera, view);
    expect(backdrop.rig.position.toArray()).toEqual([100, 200, -300]);
    expect(backdrop.rig.scale.x * 1.02).toBeLessThan(camera.far);
  });

  it("draws the tier's stars and motes, and hides the motes under reduced motion", () => {
    const backdrop = new Backdrop();
    const camera = new PerspectiveCamera();
    backdrop.setTier(BackdropTiers.TABLE.high);
    backdrop.update(camera, view);
    expect(backdrop.motes.points.visible).toBe(true);
    expect(backdrop.motes.points.geometry.drawRange.count).toBe(
      BackdropTiers.TABLE.high.motes,
    );
    backdrop.update(camera, { ...view, reducedMotion: true });
    expect(backdrop.motes.points.visible).toBe(false);
    backdrop.setTier(BackdropTiers.TABLE.low);
    backdrop.update(camera, view);
    expect(backdrop.motes.points.visible).toBe(false);
  });

  it("can be disposed before it was ever baked", () => {
    expect(() => new Backdrop().dispose()).not.toThrow();
  });
});
