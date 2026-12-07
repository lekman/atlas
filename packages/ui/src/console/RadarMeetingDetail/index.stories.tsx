import type { Meta, StoryObj } from "@storybook/react-vite";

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
