import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  STORY_NOW,
  storyClientName,
  storyEvening,
  storyMeetings,
  storyMorning,
  storyStates,
} from "../stories/radar-day";
import { RadarDayPanel } from ".";

const meta = {
  title: "Components/Radar Redesign/Day Panel",
  tags: ["autodocs"],
  component: RadarDayPanel,
  args: {
    day: storyMorning,
    states: storyStates,
    now: STORY_NOW,
    meetings: storyMeetings,
    clientName: storyClientName,
    onOpenTask: () => {},
    onOpenCalendar: () => {},
  },
  render: (args) => (
    <ConsoleComponentFrame width={1100}>
      <div className="console-radar-dashboard">
        <RadarDayPanel {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarDayPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mid-morning: the order beside today's meetings, the haul waiting for the wrap. */
export const Morning: Story = {};

/** After the wrap: the haul moves up beside the order. */
export const Evening: Story = { args: { day: storyEvening } };

/** Before the brief has run: only today's meetings. */
export const NoBrief: Story = { args: { day: null } };
