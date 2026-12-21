import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MissionsPaneSwitch } from ".";

const meta = {
  title: "Components/Console/Missions Pane Switch",
  tags: ["autodocs"],
  component: MissionsPaneSwitch,
  args: { pane: "tasks", onPane: fn(), finance: true },
  render: (args) => (
    <ConsoleComponentFrame>
      <MissionsPaneSwitch {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsPaneSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The task list shown, with the day's three other views beside it. */
export const Tasks: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Tasks" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Meetings" }));
    await expect(args.onPane).toHaveBeenCalledWith("meetings");
  },
};

/** Without a finance pack on this machine, Finance is left out. */
export const NoFinance: Story = {
  name: "No Finance",
  args: { finance: false },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole("button", { name: "Finance" }),
    ).toBeNull();
  },
};
