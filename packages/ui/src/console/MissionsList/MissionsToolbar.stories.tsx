import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MissionsToolbar } from "./MissionsToolbar";

const meta = {
  title: "Components/Console/Missions List/Toolbar",
  tags: ["autodocs"],
  component: MissionsToolbar,
  args: {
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

/** Only the range and the view: the saved filters are gone. */
export const NoSavedFilters: Story = {
  name: "No Saved Filters",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button", { name: "All open" })).toBeNull();
    await expect(canvas.getByRole("group", { name: "Range" })).toBeVisible();
  },
};

/** The backlog in the grid. */
export const BacklogGrid: Story = {
  name: "Backlog Grid",
  args: { range: "backlog", view: "grid" },
};
