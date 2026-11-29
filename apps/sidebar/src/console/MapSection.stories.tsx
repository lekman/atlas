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
  render: () => (
    <StoryConsole section="map" width={900}>
      {(state) => <MapSection state={state} />}
    </StoryConsole>
  ),
} satisfies Meta<typeof MapSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The fixtures' dataset on the map, read while the Map is open. */
export const Dataset: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("img", { name: /Star map of \d+ systems/ }),
    ).toBeInTheDocument();
  },
};
