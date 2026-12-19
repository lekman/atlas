// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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

/**
 * Two tasks of the order are asks that wait on the reader. The open one
 * has Done, which reports its task; the one already done has none.
 */
export const WithAsks: Story = {
  name: "With Asks",
  args: { asks: new Set(["device-kpis", "cut-over"]), onDone: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const done = canvas.getAllByRole("button", { name: /^Done: / });
    await expect(done).toHaveLength(1);
    await userEvent.click(done[0]!);
    await expect(args.onDone).toHaveBeenCalledWith("device-kpis");
  },
};

/** An ask being marked done: its Done waits, so a second press sends nothing. */
export const Completing: Story = {
  args: {
    asks: new Set(["device-kpis"]),
    onDone: fn(),
    completing: "device-kpis",
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Done: / }));
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};
