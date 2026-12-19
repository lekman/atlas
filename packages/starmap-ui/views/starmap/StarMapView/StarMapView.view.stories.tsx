// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { sampleDataset } from "@atlas/fixtures";
import { type Pose, Settings, Vectors } from "@atlas/starmap";
import { NoopScene } from "@atlas/starmap-scene";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type React from "react";
import { expect, waitFor } from "storybook/test";

import { StarMapScenes } from "../scenes";
import type { MapEvent } from "./types";
import { StarMapView } from "./StarMapView.view";

const scene = new NoopScene();
const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;

/** The console theme's ground and text colours, which the app sets on the page. */
const THEME = {
  "--map-ground": "#060a12",
  "--text": "#d7e0f0",
  "--secondary": "#a9b6ce",
  "--face-label": '"IBM Plex Mono", ui-monospace, Menlo, monospace',
  background: "#060a12",
} as React.CSSProperties;

const meta = {
  title: "Star Map/Star Map View",
  component: StarMapView,
  tags: ["autodocs"],
  args: { dataset: sampleDataset, palette, settings: Settings.defaults() },
  decorators: [
    (Story) => (
      <StarMapScenes.Provider value={() => scene}>
        <div style={{ width: 640, height: 360, ...THEME }}>
          <Story />
        </div>
      </StarMapScenes.Provider>
    ),
  ],
} satisfies Meta<typeof StarMapView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The canvas on the invented dataset, with a renderer that draws nothing, so the story shows the engine runs and hands over frames. */
export const OnTheSampleData: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: /Star map/ })).toBeVisible();
    await new Promise((done) => setTimeout(done, 200));
    await expect(scene.calls).toContain("draw");
  },
};

/** A renderer of its own for the outside event, so it reads only the frames that story makes. */
const outsideScene = new NoopScene();

/** A GitHub merge on Halcyon Labs that names no task, as the server sends one. */
const merged: MapEvent = {
  sequence: 1,
  receivedAt: "2026-11-30T12:00:00Z",
  event: {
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
};

/** An event from an outside system comes down from deep space onto its client's star as a violet beam, with no caption and no camera move. */
export const AnOutsideEvent: Story = {
  args: { events: [merged] },
  decorators: [
    (Story) => (
      <StarMapScenes.Provider value={() => outsideScene}>
        <Story />
      </StarMapScenes.Provider>
    ),
  ],
  play: async () => {
    await waitFor(() =>
      expect(outsideScene.frame?.beams.map((b) => b.kind)).toEqual(["outside"]),
    );
    await expect(outsideScene.frame?.caption).toBeNull();
  },
};

/** A renderer of its own for the touch story, so it reads only the frames that story makes. */
const touchScene = new NoopScene();

/** The camera's distance from what it looks at, its angle above the plane, and its bearing around it. */
const framing = (pose: Pose) => {
  const [x, y, z] = Vectors.subtract(pose.position, pose.target);
  return {
    distance: Math.hypot(x, y, z),
    elevation: Math.atan2(y, Math.hypot(x, z)),
    azimuth: Math.atan2(z, x),
  };
};

/** Where the pinned ship's shot looks in the renderer's last frame: the ship, or part way to the rock it works. */
const shipTarget = (scene: NoopScene, id: string) => {
  const ship = scene.frame?.ships.find((s) => s.id === id);
  if (!ship) return null;
  return ship.laser
    ? ship.position.map((p, i) => p + (ship.laser![i]! - p) * 0.4)
    : ship.position;
};

/** One frame of the browser, so each finger move lands in its own frame. */
const nextFrame = () =>
  new Promise((done) => requestAnimationFrame(() => done(null)));

/**
 * Two fingers on the canvas while it follows a ship: they spread, then
 * drag down, then drag sideways. The camera comes nearer, rises and
 * turns, and the ship's shot stays in the middle: the camera still looks
 * at the same point it did before.
 */
export const TwoFingersMoveTheView: Story = {
  args: {
    settings: { ...Settings.defaults(), camera: "pinned", pinned: "roll-call" },
  },
  decorators: [
    (Story) => (
      <StarMapScenes.Provider value={() => touchScene}>
        <Story />
      </StarMapScenes.Provider>
    ),
  ],
  play: async ({ canvas }) => {
    const picture = canvas.getByRole("img", { name: /Star map/ });
    // The renderer is shared by every run of this story, so wait for this run's first frame.
    touchScene.frame = null;
    await waitFor(() => expect(touchScene.frame?.camera).toBeTruthy());
    const before = framing(touchScene.frame!.camera);
    const box = picture.getBoundingClientRect();
    const fire = (type: string, pointerId: number, x: number, y: number) =>
      picture.dispatchEvent(
        new PointerEvent(type, {
          pointerId,
          pointerType: "touch",
          clientX: box.left + x,
          clientY: box.top + y,
          bubbles: true,
          cancelable: true,
        }),
      );
    const fingers = async (a: [number, number], b: [number, number]) => {
      fire("pointermove", 1, ...a);
      fire("pointermove", 2, ...b);
      await nextFrame();
    };
    fire("pointerdown", 1, 280, 180);
    fire("pointerdown", 2, 360, 180);
    for (let i = 1; i <= 8; i++)
      await fingers([280 - 8 * i, 180], [360 + 8 * i, 180]);
    for (let i = 1; i <= 10; i++)
      await fingers([216, 180 + 5 * i], [424, 180 + 5 * i]);
    for (let i = 1; i <= 10; i++)
      await fingers([216 + 5 * i, 230], [424 + 5 * i, 230]);
    fire("pointerup", 1, 266, 230);
    fire("pointerup", 2, 474, 230);
    await nextFrame();
    const camera = touchScene.frame!.camera;
    const after = framing(camera);
    // A drag across the canvas's shorter side turns the view half a turn.
    // The dead zone swallows the first frames of each drag, so expect at
    // least half of the 50 pixels down and 50 sideways.
    const turned = (25 * Math.PI) / Math.min(box.width, box.height);
    await expect(after.distance).toBeLessThan(before.distance * 0.6);
    await expect(after.elevation - before.elevation).toBeGreaterThan(turned);
    const bearing = after.azimuth - before.azimuth;
    const across = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    await expect(across).toBeGreaterThan(turned);
    const target = shipTarget(touchScene, "roll-call");
    await expect(target).not.toBeNull();
    for (const [i, value] of camera.target.entries())
      await expect(value).toBeCloseTo(target![i]!, 6);
  },
};

/** A renderer of its own for the mouse story, so it reads only the frames that story makes. */
const mouseScene = new NoopScene();

/**
 * The mouse grabs the canvas while it follows a ship: a drag down and to
 * the right raises and turns the camera, and the wheel scrolled up brings
 * it nearer. The ship's shot stays in the middle, and the page under the
 * canvas does not scroll.
 */
export const TheMouseMovesTheView: Story = {
  args: {
    settings: { ...Settings.defaults(), camera: "pinned", pinned: "roll-call" },
  },
  decorators: [
    (Story) => (
      <StarMapScenes.Provider value={() => mouseScene}>
        <Story />
      </StarMapScenes.Provider>
    ),
  ],
  play: async ({ canvas }) => {
    const picture = canvas.getByRole("img", { name: /Star map/ });
    mouseScene.frame = null;
    await waitFor(() => expect(mouseScene.frame?.camera).toBeTruthy());
    const before = framing(mouseScene.frame!.camera);
    const box = picture.getBoundingClientRect();
    const fire = (type: string, x: number, y: number) =>
      picture.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          pointerType: "mouse",
          button: 0,
          buttons: type === "pointerup" ? 0 : 1,
          clientX: box.left + x,
          clientY: box.top + y,
          bubbles: true,
          cancelable: true,
        }),
      );
    fire("pointerdown", 320, 180);
    await expect(getComputedStyle(picture).cursor).toBe("grabbing");
    for (let i = 1; i <= 10; i++) {
      fire("pointermove", 320 + 5 * i, 180 + 5 * i);
      await nextFrame();
    }
    fire("pointerup", 370, 230);
    await expect(getComputedStyle(picture).cursor).toBe("grab");
    const scroll = new WheelEvent("wheel", {
      deltaY: -300,
      bubbles: true,
      cancelable: true,
    });
    picture.dispatchEvent(scroll);
    await expect(scroll.defaultPrevented).toBe(true);
    await nextFrame();
    await nextFrame();
    const camera = mouseScene.frame!.camera;
    const after = framing(camera);
    // 50 pixels down and 50 across, less the dead zone, at half a turn across the shorter side.
    const turned = (40 * Math.PI) / Math.min(box.width, box.height);
    await expect(after.elevation - before.elevation).toBeGreaterThan(turned);
    const bearing = after.azimuth - before.azimuth;
    await expect(
      Math.atan2(Math.sin(bearing), Math.cos(bearing)),
    ).toBeGreaterThan(turned);
    await expect(after.distance).toBeLessThan(before.distance * 0.7);
    const target = shipTarget(mouseScene, "roll-call");
    await expect(target).not.toBeNull();
    for (const [i, value] of camera.target.entries())
      await expect(value).toBeCloseTo(target![i]!, 6);
  },
};
