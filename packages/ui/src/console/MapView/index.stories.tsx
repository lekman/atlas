import { sampleDataset } from "@atlas/fixtures";
import { NoopScene } from "@atlas/starmap-scene";
import { StarMapScenes } from "@atlas/starmap-ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MapView } from ".";

const scene = new NoopScene();

/**
 * The console's Map: the 3D Star Map on the invented dataset. Stories draw
 * with a renderer that draws nothing, so they need no WebGL; the play
 * checks the engine hands it frames.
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
    <StarMapScenes.Provider value={() => scene}>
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

/** The Star Map on the sample data, the engine running. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(
      page.getByRole("img", { name: /Star map/ }),
    ).toBeInTheDocument();
    await new Promise((done) => setTimeout(done, 200));
    await expect(scene.calls).toContain("draw");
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
