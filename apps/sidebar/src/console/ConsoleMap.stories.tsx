import { ThreeScene, WebGlPipeline } from "@atlas/starmap-three";
import { StarMapScenes } from "@atlas/starmap-ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import "@atlas/ui/console/fonts";

import { ConsoleApp } from "./ConsoleApp";
import { mapAnswering, storyMapStats } from "./stories/story-map-stats";
import { STORY_NOW, storyConfig, storyRuntime } from "./stories/story-runtime";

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

/**
 * The whole console opened on the Map, drawn with the real renderer. It is
 * left out of the story tests for the reason the Star Map's Backdrop
 * stories give: the tests' browser draws WebGL in software, and the whole
 * map takes longer than a test may run. The Map Section's own stories test
 * the same console with a renderer that draws nothing.
 */
const meta = {
  title: "Pages/Console on the Map",
  tags: ["autodocs", "!test"],
  component: ConsoleApp,
  parameters: { layout: "fullscreen" },
  args: {
    config: storyConfig,
    now: STORY_NOW,
    section: "map",
    runtime: storyRuntime(mapAnswering(storyMapStats)),
  },
  argTypes: { runtime: { control: false }, config: { control: false } },
  decorators: [
    (Story) => (
      <StarMapScenes.Provider value={scenes}>
        <Story />
      </StarMapScenes.Provider>
    ),
  ],
} satisfies Meta<typeof ConsoleApp>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The invented clients as star systems, their workstreams as planets, their
 * tasks as rocks and their agents as ships, with the pilot's level and
 * streak in the corner. The README's picture of the Map comes from this
 * story.
 */
export const StarMap: Story = {
  name: "Star Map",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("img", { name: /Star map/ }),
    ).toBeVisible();
  },
};
