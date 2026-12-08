import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  STORY_NOW,
  storyClientName,
  storyMeetings,
} from "../stories/radar-day";
import { RadarAgenda } from ".";

const meta = {
  title: "Components/Radar Redesign/Agenda",
  tags: ["autodocs"],
  component: RadarAgenda,
  args: {
    meetings: storyMeetings,
    now: STORY_NOW,
    clientName: storyClientName,
    onOpenCalendar: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={420}>
      <RadarAgenda {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarAgenda>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Today's meetings with the next one marked; Open calendar reports the switch. */
export const Today: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Next/)).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", { name: "Open calendar" }),
    );
    await expect(args.onOpenCalendar).toHaveBeenCalled();
  },
};

/** A day with no meetings. */
export const NoMeetings: Story = { args: { meetings: [] } };
