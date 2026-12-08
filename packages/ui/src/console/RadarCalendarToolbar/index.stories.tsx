import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { STORY_NOW } from "../stories/radar-day";
import { RadarCalendarToolbar } from ".";

const meta = {
  title: "Components/Radar Redesign/Calendar Toolbar",
  tags: ["autodocs"],
  component: RadarCalendarToolbar,
  args: {
    span: "week",
    onSpan: fn(),
    day: STORY_NOW,
    onDay: fn(),
    now: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <RadarCalendarToolbar {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarCalendarToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** This week, Monday to Sunday; Next week reports the Thursday a week on. */
export const ThisWeek: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Mon 9 Mar to Sun 15 Mar")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Today" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Next week" }));
    await expect(args.onDay).toHaveBeenCalledWith(new Date(2026, 2, 19));
  },
};

/** One day, a week ahead: Today is not pressed, and Previous day steps back one day. */
export const ADayAhead: Story = {
  args: { span: "day", day: new Date(2026, 2, 19) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Thu 19 Mar")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Today" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Previous day" }));
    await expect(args.onDay).toHaveBeenCalledWith(new Date(2026, 2, 18));
  },
};
