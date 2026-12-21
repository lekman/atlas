// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { sampleDataset } from "@atlas/fixtures";
import { NoopScene } from "@atlas/starmap-scene";
import { type SceneMaker, StarMapScenes } from "@atlas/starmap-ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyMapStats } from "../stories/map-stats";
import { MapView } from ".";

/** The renderers made for the story on screen, newest last, so a play checks its own mount. */
const made: NoopScene[] = [];
const recorder: SceneMaker = () => {
  const scene = new NoopScene();
  made.push(scene);
  return scene;
};

/**
 * The console's Map: the 3D Star Map on the invented dataset. Stories draw
 * with a renderer that draws nothing, so they need no WebGL; the play
 * checks the engine hands this mount's renderer frames.
 */
const meta = {
  title: "Components/Console/Map View",
  tags: ["autodocs"],
  component: MapView,
  args: {
    dataset: sampleDataset,
    systemOf: (clientId: string) => clientId,
    scope: null,
    systemName: (system: string) => system,
    onScope: fn(),
    onOpenAgent: fn(),
    onOpenTask: fn(),
  },
  render: (args) => (
    <StarMapScenes.Provider value={recorder}>
      <ConsoleComponentFrame>
        <div style={{ position: "relative", height: 560 }}>
          <MapView {...args} />
        </div>
      </ConsoleComponentFrame>
    </StarMapScenes.Provider>
  ),
} satisfies Meta<typeof MapView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The Star Map on the sample data, the engine running and drawing into this mount's renderer. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(
      page.getByRole("img", { name: /Star map/ }),
    ).toBeInTheDocument();
    const mine = made[made.length - 1]!;
    await waitFor(() => expect(mine.calls).toContain("draw"));
  },
};

/** Opens the XP window from its level pill, where the map is small enough to start with the pill. */
const openXpWindow = async (page: ReturnType<typeof within>) => {
  await waitFor(() =>
    expect(
      page.queryByRole("region", { name: "Your progress" }) ??
        page.queryByRole("button", { name: /Level \d+/ }),
    ).not.toBeNull(),
  );
  const pill = page.queryByRole("button", { name: /Level \d+/ });
  if (pill) await userEvent.click(pill);
};

/** With stats from the host: the XP window at the bottom right of the map, opened from its pill on a small map. */
export const WithStats: Story = {
  args: { stats: storyMapStats },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await openXpWindow(page);
    await waitFor(() =>
      expect(page.getByRole("region", { name: "Your progress" })).toBeVisible(),
    );
  },
};

/** Narrowed to Kestrel Freight with stats: its card shows under the pilot card. */
export const WithSystemStats: Story = {
  args: { stats: storyMapStats, scope: "kestrel" },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await openXpWindow(page);
    await waitFor(() =>
      expect(
        page.getByRole("region", { name: "Kestrel Freight stats" }),
      ).toBeVisible(),
    );
  },
};

/** No stats from the host, as an older server sends: the map draws with no cards. */
export const StatsMissing: Story = {
  args: { stats: null },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(
      page.getByRole("img", { name: /Star map/ }),
    ).toBeInTheDocument();
    await expect(
      page.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
  },
};

/** Before Atlas answers: a plain line instead of an empty canvas. */
export const Waiting: Story = {
  args: { dataset: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Reading the map…"),
    ).toBeInTheDocument();
  },
};

/** A browser with WebGL turned off: the Map says so instead of showing a blank canvas. */
export const NoWebGl: Story = {
  render: (args) => (
    <StarMapScenes.Provider value={() => null}>
      <ConsoleComponentFrame>
        <div style={{ position: "relative", height: 560 }}>
          <MapView {...args} />
        </div>
      </ConsoleComponentFrame>
    </StarMapScenes.Provider>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText(/needs WebGL/),
    ).toBeInTheDocument();
  },
};
