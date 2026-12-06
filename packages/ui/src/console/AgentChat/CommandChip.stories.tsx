import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { CommandChip } from "./CommandChip";

const meta = {
  title: "Components/Console/Agent Chat/Command Chip",
  tags: ["autodocs"],
  component: CommandChip,
  args: { name: "/context", args: "" },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <CommandChip {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof CommandChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A command with no arguments, read aloud as a command. */
export const Plain: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("/context")).toBeVisible();
  },
};

/** A command with what was typed after it. */
export const WithArguments: Story = {
  name: "With Arguments",
  args: { name: "/model", args: "depot-fast" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("depot-fast")).toBeVisible();
  },
};
