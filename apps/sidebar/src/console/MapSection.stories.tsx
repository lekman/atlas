import { NoopScene } from "@atlas/starmap-scene";
import { StarMapScenes } from "@atlas/starmap-ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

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

/** Beams on the Map: the console's open asks, answered through Beam's own call to Commander. */
export const Beams: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /^Show Beams\s*,\s*\d+ waiting on you$/,
      }),
    );
    await userEvent.click(
      canvas.getByRole("button", {
        name: /kestrel planner asks/,
        pressed: false,
      }),
    );
    const window = within(canvas.getByRole("region", { name: "Beam details" }));
    await userEvent.click(window.getByRole("button", { name: "Thursday" }));
    await userEvent.click(window.getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(canvas.getByText("Sent to kestrel planner.")).toBeVisible(),
    );
    await expect(canvas.queryByText("kestrel planner asks")).toBeNull();
  },
};

/** An Atlas question whose session went offline after it asked is over: Beam still lists it, the Map's Beams leaves it out. */
export const EndedSessionLeftOut: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Show Beams/ }),
    );
    const panel = within(canvas.getByRole("region", { name: "Beams" }));
    await expect(
      await panel.findByText("kestrel planner asks"),
    ).toBeInTheDocument();
    await expect(panel.queryByText(/^lab.notes asks$/i)).toBeNull();
  },
};
