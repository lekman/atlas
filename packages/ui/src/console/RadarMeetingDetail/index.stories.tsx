// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyClientName, storyMeetings } from "../stories/radar-day";
import { RadarMeetingDetail } from ".";

const meeting = (id: string) => storyMeetings.find((m) => m.id === id)!;

const meta = {
  title: "Components/Radar Redesign/Meeting Detail",
  tags: ["autodocs"],
  component: RadarMeetingDetail,
  args: { meeting: meeting("m6"), clientName: storyClientName },
  render: (args) => (
    <ConsoleComponentFrame width={402}>
      <RadarMeetingDetail {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarMeetingDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An online meeting, with Join. */
export const Online: Story = {};

/** A meeting in a room, with no join link. */
export const InARoom: Story = { args: { meeting: meeting("m8") } };

/** An all-day event. */
export const AllDay: Story = { args: { meeting: meeting("m12") } };

/** A night change that runs past midnight names the day it ends, so it never reads as one hour. */
export const PastMidnight: Story = {
  args: {
    meeting: {
      ...meeting("m10"),
      title: "Overnight cut-over",
      start: new Date(2026, 2, 12, 23, 0),
      end: new Date(2026, 2, 13, 1, 0),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Thursday 12 March, 23:00, to Friday 13 March, 01:00"),
    ).toBeVisible();
  },
};
