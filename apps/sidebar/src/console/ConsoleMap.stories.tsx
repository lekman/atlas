import { fleetDataset } from "@atlas/fixtures";
import { Settings, type StarMapSettings } from "@atlas/starmap";
import { MemorySettingsStore } from "@atlas/starmap-scene";
import { ThreeScene, WebGlPipeline } from "@atlas/starmap-three";
import { StarMapScenes, StarMapSettingsStore } from "@atlas/starmap-ui";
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
/** The map's tools answered with the fleet of five clients and twenty agents. */
const fleet = () =>
  storyRuntime({
    ...mapAnswering(storyMapStats),
    "host:dashboard/atlas_map": () => ({
      structuredContent: {
        dataset: fleetDataset,
        fetchedAt: STORY_NOW.toISOString(),
        systems: {},
      },
    }),
  });

/** A settings store that opens the map in one view, fresh for each story. */
const opening = (view: StarMapSettings["view"]) =>
  new MemorySettingsStore({ ...Settings.defaults(), view });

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
    (Story, { parameters }) => (
      <StarMapScenes.Provider value={scenes}>
        {parameters.store ? (
          <StarMapSettingsStore.Provider value={parameters.store}>
            <Story />
          </StarMapSettingsStore.Provider>
        ) : (
          <Story />
        )}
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

/**
 * Chart view on a fleet as large as an operator's own: five clients beside
 * the home company and twenty agents. The names keep apart: a label with
 * no room on its own side hangs on the other side of its body, and one
 * with room on neither side waits until it has, tasks first and client
 * names last. No name sits under Controls or Fleet.
 */
export const ChartViewOfAFleet: Story = {
  name: "Chart View of a Fleet",
  args: { runtime: fleet() },
  parameters: { store: opening("chart") },
  play: StarMap.play,
};

/** The same fleet in the 3D view, where the camera moves between systems and names come and go with it. */
export const ThreeDViewOfAFleet: Story = {
  name: "3D View of a Fleet",
  args: { runtime: fleet() },
  parameters: { store: opening("3d") },
  play: StarMap.play,
};
