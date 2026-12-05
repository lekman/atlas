import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SessionInput } from "./SessionInput";

const meta = {
  title: "Components/Console/Session Input",
  tags: ["autodocs"],
  component: SessionInput,
  args: { agentName: "Field Laptop", onSend: fn() },
  render: (args) => (
    <ConsoleComponentFrame>
      <SessionInput {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SessionInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Enter sends the line, as Send does; the hint says which keys cannot be sent. */
export const Empty: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const line = canvas.getByRole("textbox", {
      name: "A line for Field Laptop",
    });
    await expect(line).toHaveAccessibleDescription(
      /arrows, Escape and Tab are not supported/,
    );
    await userEvent.type(line, "Check the yard dashboard{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith("Check the yard dashboard");
  },
};

/** The line was sent. */
export const Sent: Story = {
  args: { result: { tone: "ok", text: "Sent to server/t8." } },
};

/** A line the host refused stays in the input, so the reader can send it again. */
export const Refused: Story = {
  args: {
    onSend: fn(async () => false),
    result: { tone: "bad", text: "Not sent: the agent's turn is not over." },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const line = canvas.getByRole("textbox", {
      name: "A line for Field Laptop",
    });
    await userEvent.type(line, "Move the depot next{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith("Move the depot next");
    await expect(line).toHaveValue("Move the depot next");
  },
};
