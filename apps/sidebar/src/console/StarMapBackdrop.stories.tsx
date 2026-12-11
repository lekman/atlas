import { sampleDataset } from "@atlas/fixtures";
import { type SceneFrame, Settings } from "@atlas/starmap";
import { ThreeScene, WebGlPipeline } from "@atlas/starmap-three";
import { StarMapScenes, StarMapView } from "@atlas/starmap-ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type React from "react";
import { useEffect, useRef } from "react";
import { expect } from "storybook/test";

/** The console's status colours, which the app hands the Star Map. */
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

/** The console's renderer, as `main.tsx` makes it: without WebGL it draws nothing. */
const scenes = (canvas: HTMLCanvasElement) => {
  try {
    return new ThreeScene(
      (world, camera) => new WebGlPipeline(canvas, world, camera),
    );
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: a story browser without WebGL shows the console with no Map
  } catch {
    return null;
  }
};

/** A frame with nothing in it but the camera, looking down on the map's middle as the galaxy shot does. */
const empty = (time: number): SceneFrame => ({
  time,
  view: "3d",
  reducedMotion: false,
  camera: { position: [-820, 420, 380], target: [0, 0, 0], fov: 50 },
  ships: [],
  planets: [],
  tasks: [],
  beams: [],
  labels: [],
  caption: null,
});

/**
 * The backdrop with no galaxy in front of it, drawn once from a fixed
 * camera: nothing in it moves without an event, so one frame shows it all.
 */
function SkyAlone() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const scene = element ? scenes(element) : null;
    if (!element || !scene) return;
    const box = element.getBoundingClientRect();
    scene.resize(box.width, box.height, window.devicePixelRatio);
    const request = requestAnimationFrame(() => scene.draw(empty(0)));
    return () => {
      cancelAnimationFrame(request);
      scene.dispose();
    };
  }, []);
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label="Deep space behind the Star Map"
      style={{ width: "100%", height: "100%", display: "block" }}
    />
  );
}

/**
 * Both stories draw with the console's real renderer, so they are left
 * out of the story tests. The tests' browser draws WebGL in software, and
 * on a CI runner the sky's bake alone took 16 s and starved the stories
 * running beside it; the whole map, with or without this backdrop, takes
 * longer than a test may run. The backdrop's logic has unit specs in
 * `@atlas/starmap-three`, and the Star Map View's own stories test the
 * view with a renderer that draws nothing.
 */
const meta = {
  title: "Star Map/Backdrop",
  component: StarMapView,
  tags: ["autodocs", "!test"],
  args: { dataset: sampleDataset, palette, settings: Settings.defaults() },
  decorators: [
    (Story) => (
      <StarMapScenes.Provider value={scenes}>
        <div
          style={{ width: 640, height: 360, position: "relative", ...THEME }}
        >
          <Story />
        </div>
      </StarMapScenes.Provider>
    ),
  ],
} satisfies Meta<typeof StarMapView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The nebula, the stars and the dust with nothing in front of them, so the sky can be judged on its own. A browser without WebGL shows the ground colour. */
export const TheSkyAlone: Story = {
  render: () => <SkyAlone />,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("img", { name: "Deep space behind the Star Map" }),
    ).toBeVisible();
  },
};

/** The Star Map View on the invented dataset with the console's real renderer, so the sky sits behind systems, ships and their status rings. The invented Invoices agent flies the carrier, as the commander would. */
export const OnTheSampleData: Story = {
  args: { settings: { ...Settings.defaults(), carrierAgents: ["invoices"] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: /Star map/ })).toBeVisible();
  },
};

/** The camera on one working ship, so the asteroid it mines can be judged up close: the ore in the rock, the laser, the sparks, and the chips of ore that drift to the ship. */
export const AShipMiningItsRock: Story = {
  args: {
    settings: { ...Settings.defaults(), camera: "pinned", pinned: "schema" },
  },
  play: OnTheSampleData.play,
};
