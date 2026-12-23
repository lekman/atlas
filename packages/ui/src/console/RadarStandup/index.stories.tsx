// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyMorning } from "../stories/radar-day";
import { RadarStandup } from ".";

const meta = {
  title: "Components/Radar Redesign/Stand-up",
  tags: ["autodocs"],
  component: RadarStandup,
  args: { standup: storyMorning.standup!, storage: null },
  render: (args) => (
    <ConsoleComponentFrame width={480}>
      <RadarStandup {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarStandup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Closed, as it starts: the intention alone, with its virtue as a badge. */
export const Confirmed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Yesterday's good")).not.toBeVisible();
    await expect(canvas.getByRole("button", { name: "Expand" })).toBeVisible();
  },
};

/** Opened: the other parts and today's promises, and Collapse folds them again. */
export const Expanded: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Expand" }));
    await expect(canvas.getByText("Yesterday's good")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Collapse" }));
    await expect(canvas.getByText("Yesterday's good")).not.toBeVisible();
  },
};

/** A stand-up the reader has not confirmed yet says so. */
export const NotConfirmed: Story = {
  args: { standup: { ...storyMorning.standup!, confirmed: false } },
};
