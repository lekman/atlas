import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { ChatFold } from "./ChatFold";

const meta = {
  title: "Components/Console/Agent Chat/Chat Fold",
  tags: ["autodocs"],
  component: ChatFold,
  args: {
    label: "Thinking",
    text: "List the queues first, to see each load.",
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <ChatFold {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ChatFold>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The agent's thinking, folded to one small line; a click shows it. */
export const Thinking: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const line = canvas.getByRole("button", { name: "Thinking" });
    await expect(canvas.queryByText(/List the queues first/)).toBeNull();
    await userEvent.click(line);
    await expect(canvas.getByText(/List the queues first/)).toBeVisible();
  },
};

/** A background task's notification: small, so it never reads as the person writing. */
export const TaskNotification: Story = {
  name: "Task Notification",
  args: {
    label: "Task notification · Background check of yard-new finished",
    text: "task-id: b7\nstatus: completed",
  },
};

/** A slash command has nothing more to show, so its line does not open. */
export const Command: Story = {
  args: { label: "Command · /clear", text: "" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Command · /clear")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
