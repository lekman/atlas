import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MissionsToolbar } from "./MissionsToolbar";

const meta = {
  title: "Components/Console/Missions List/Toolbar",
  tags: ["autodocs"],
  component: MissionsToolbar,
  args: {
    saved: "open",
    onSaved: fn(),
    range: "today",
    view: "list",
    onRangeChange: fn(),
    onViewChange: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <MissionsToolbar {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The range and view switches report the choice. */
export const Today: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Tomorrow" }));
    await expect(args.onRangeChange).toHaveBeenCalledWith("tomorrow");
    await userEvent.click(canvas.getByRole("button", { name: "Grid" }));
    await expect(args.onViewChange).toHaveBeenCalledWith("grid");
  },
};

/** Today's order needs no range, so its switch is gone; a pick reports the saved filter. */
export const TodaysOrder: Story = {
  name: "Today's Order",
  args: { saved: "order" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("group", { name: "Range" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "All open" }));
    await expect(args.onSaved).toHaveBeenCalledWith("open");
  },
};

/** The backlog in the grid. */
export const BacklogGrid: Story = {
  name: "Backlog Grid",
  args: { range: "backlog", view: "grid" },
};
