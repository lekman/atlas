import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { RadarSection } from "./RadarSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Radar Section",
  tags: ["autodocs"],
  component: RadarSection,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="radar">
      {(state) => <RadarSection state={state} />}
    </StoryConsole>
  ),
} satisfies Meta<typeof RadarSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The week's meetings: here only the worklist's, since the page has no calendar connector. */
export const Meetings: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The calendar merges after the feeds answer, which a busy CI machine can take over a second to do.
    await expect(
      await canvas.findByText("Halcyon weekly sync", {}, { timeout: 5000 }),
    ).toBeVisible();
  },
};
