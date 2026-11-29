import { sampleDataset } from "@atlas/fixtures";
import { Settings } from "@atlas/starmap";
import { NoopScene } from "@atlas/starmap-scene";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type React from "react";
import { expect } from "storybook/test";

import { StarMapScenes } from "../scenes";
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
