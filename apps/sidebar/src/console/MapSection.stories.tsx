import { NoopScene } from "@atlas/starmap-scene";
import { StarMapScenes } from "@atlas/starmap-ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { MapSection } from "./MapSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Map Section",
  tags: ["autodocs"],
  component: MapSection,
  args: fromConsole,
  argTypes: consoleArgTypes,
  // A renderer that draws nothing, so the story needs no WebGL.
  render: () => (
    <StarMapScenes.Provider value={() => new NoopScene()}>
      <StoryConsole section="map" width={900}>
        {(state) => <MapSection state={state} />}
      </StoryConsole>
    </StarMapScenes.Provider>
  ),
} satisfies Meta<typeof MapSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The fixtures' dataset on the 3D Star Map, read while the Map is open. */
export const Dataset: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("img", { name: /Star map/ }),
    ).toBeInTheDocument();
  },
};
