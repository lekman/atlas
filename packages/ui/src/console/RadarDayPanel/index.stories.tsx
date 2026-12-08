import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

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

const { brief: _brief, ...eveningWithoutBrief } = storyEvening;

const meta = {
  title: "Components/Radar Redesign/Day Panel",
  tags: ["autodocs"],
  component: RadarDayPanel,
  args: {
    day: storyMorning,
    states: storyStates,
    now: STORY_NOW,
    statesAt: STORY_NOW,
    meetings: storyMeetings,
    clientName: storyClientName,
    onOpenTask: () => undefined,
    onOpenCalendar: () => undefined,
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

/** A stand-up and a wrap without a brief: both still show, with a line where the order would be. */
export const WrapWithoutABrief: Story = {
  args: {
    day: eveningWithoutBrief,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("The morning brief has not run today."),
    ).toBeVisible();
    await expect(
      canvas.getByRole("heading", { name: /Day's haul/ }),
    ).toBeVisible();
  },
};
