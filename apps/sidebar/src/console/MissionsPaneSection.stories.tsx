import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { MissionsPaneSection } from "./MissionsPaneSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Missions Pane Section",
  tags: ["autodocs"],
  component: MissionsPaneSection,
  args: { ...fromConsole, pane: "meetings" },
  argTypes: consoleArgTypes,
  render: (args) => (
    <StoryConsole section="missions" width={720}>
      {(state) => <MissionsPaneSection state={state} pane={args.pane} />}
    </StoryConsole>
  ),
} satisfies Meta<typeof MissionsPaneSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The meetings pane: today's agenda above the calendar, with no button to open the calendar it sits above. */
export const Meetings: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("heading", { name: "Meetings today" }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Open calendar" }),
    ).toBeNull();
  },
};

/** The trackers' tickets, by where they stand. */
export const Tickets: Story = {
  args: { pane: "tickets" },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("region", { name: "Tickets" }),
    ).toBeVisible();
  },
};
