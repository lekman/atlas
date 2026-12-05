import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentMessageForm } from ".";

const meta = {
  title: "Components/Console/Agent Message Form",
  tags: ["autodocs"],
  component: AgentMessageForm,
  args: { agentName: "Ops Desk", onMessage: fn(), onNudge: fn() },
  render: (args) => (
    <ConsoleComponentFrame>
      <AgentMessageForm {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentMessageForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A message goes through Commander's relay; Nudge asks for a status. */
export const Empty: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Your message to Ops Desk" }),
      "Start with the depot",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onMessage).toHaveBeenCalledWith("Start with the depot");
    await userEvent.click(canvas.getByRole("button", { name: "Nudge" }));
    await expect(args.onNudge).toHaveBeenCalled();
  },
};

/** The last message was sent. */
export const Sent: Story = {
  args: { result: { tone: "ok", text: "Sent to Ops Desk." } },
};
