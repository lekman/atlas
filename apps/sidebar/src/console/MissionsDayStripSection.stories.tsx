import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { MissionsDayStripSection } from "./MissionsDayStripSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Missions Day Strip Section",
  tags: ["autodocs"],
  component: MissionsDayStripSection,
  args: { ...fromConsole, pane: "tasks" },
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="missions">
      {(state) => <MissionsDayStripSection state={state} pane="tasks" />}
    </StoryConsole>
  ),
} satisfies Meta<typeof MissionsDayStripSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The day on the invented data: the pane switch, then progress on the brief and the stand-up. */
export const OnTheDay: Story = {
  name: "On the Day",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("region", { name: "Progress on the brief" }),
    ).toBeVisible();
  },
};
