import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { CalendarGrid } from "../radar-day";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  STORY_NOW,
  storyClientName,
  storyMeetings,
} from "../stories/radar-day";
import { RadarCalendarDay } from ".";

const today = new Date(STORY_NOW);
today.setHours(0, 0, 0, 0);

const meta = {
  title: "Components/Radar Redesign/Calendar Day",
  tags: ["autodocs"],
  component: RadarCalendarDay,
  args: {
    day: today,
    meetings: storyMeetings,
    now: STORY_NOW,
    hours: CalendarGrid.hours(storyMeetings, [today]),
    selectedId: null,
    onSelect: fn(),
    clientName: storyClientName,
  },
  render: (args) => (
    <ConsoleComponentFrame width={320}>
      <div className="console-radar-dashboard">
        <RadarCalendarDay {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarCalendarDay>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Today: two meetings overlap at eleven and share the width; the line marks 09:40. Picking one reports it. */
export const Today: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("listitem", { name: "Now, 09:40" }),
    ).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", { name: /TLS change board/ }),
    );
    await expect(args.onSelect).toHaveBeenCalled();
  },
};
