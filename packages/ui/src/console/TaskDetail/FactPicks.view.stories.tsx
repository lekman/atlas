import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { detailsItem } from "../../sidebar/stories/details";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { GradePicks, StatusPick } from "./FactPicks.view";

const meta = {
  title: "Components/Console/Task Detail Parts/Fact Picks",
  tags: ["autodocs"],
  component: StatusPick,
  args: {
    task: detailsItem,
    statusWord: "Doing",
    onDone: fn(),
    onState: fn(async () => null),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <StatusPick {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof StatusPick>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A database task sets its state from the Status dropdown. */
export const DatabaseStatus: Story = {
  name: "Database Status",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Status" }),
      "review",
    );
    await expect(args.onState).toHaveBeenCalledWith(args.task, "review");
  },
};

/** A Dashboard.md task can only be marked done. */
export const DashboardStatus: Story = {
  name: "Dashboard Status",
  args: { task: { ...detailsItem, ref: "dash:7" } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Status" }),
      "done",
    );
    await expect(args.onDone).toHaveBeenCalledWith(args.task);
  },
};

/** Value and effort, each its own dropdown on a database task. */
export const Grade: Story = {
  render: (args) => (
    <ConsoleComponentFrame>
      <GradePicks task={args.task} onAssess={fn(async () => null)} />
    </ConsoleComponentFrame>
  ),
};

/** A task that cannot be graded here shows its grade in words. */
export const GradeInWords: Story = {
  name: "Grade in Words",
  render: (args) => (
    <ConsoleComponentFrame>
      <GradePicks task={args.task} />
    </ConsoleComponentFrame>
  ),
};
