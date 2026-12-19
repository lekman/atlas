// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyMorning } from "../stories/radar-day";
import { RadarStandup } from ".";

const meta = {
  title: "Components/Radar Redesign/Stand-up",
  tags: ["autodocs"],
  component: RadarStandup,
  args: { standup: storyMorning.standup! },
  render: (args) => (
    <ConsoleComponentFrame width={480}>
      <RadarStandup {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarStandup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The five parts and today's promise. */
export const Confirmed: Story = {};

/** A stand-up the reader has not confirmed yet says so. */
export const NotConfirmed: Story = {
  args: { standup: { ...storyMorning.standup!, confirmed: false } },
};
