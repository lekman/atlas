import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  storyClientName,
  storyMorning,
  storyStates,
} from "../stories/radar-day";
import { RadarTodayOrder } from ".";

const meta = {
  title: "Components/Radar Redesign/Today Order",
  tags: ["autodocs"],
  component: RadarTodayOrder,
  args: {
    brief: storyMorning.brief!,
    states: storyStates,
    clientName: storyClientName,
    onOpen: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <RadarTodayOrder {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarTodayOrder>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The brief's order with each task's standing now; Open reports the task. */
export const MidMorning: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Open Partner webhooks" }),
    );
    await expect(args.onOpen).toHaveBeenCalledWith("webhooks");
  },
};

/** A day with nothing planned. */
export const NothingPlanned: Story = {
  args: { brief: { ...storyMorning.brief!, planned: [] } },
};
