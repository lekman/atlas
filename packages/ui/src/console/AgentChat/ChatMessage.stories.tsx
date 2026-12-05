import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { ChatMessage } from "./ChatMessage";

const meta = {
  title: "Components/Console/Agent Chat/Chat Message",
  tags: ["autodocs"],
  component: ChatMessage,
  args: {
    from: "agent",
    agentName: "Field Laptop",
    at: "2026-10-19T07:06:00.000Z",
    text: "The five yard alerts now go to **yard-new**.\n\nShall I move the depot alerts next?",
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <ChatMessage {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ChatMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The agent's message, under its name, drawn from Markdown. */
export const FromTheAgent: Story = {
  name: "From the Agent",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Field Laptop")).toBeVisible();
    await expect(
      canvas.getByText("yard-new", { selector: "strong" }),
    ).toBeVisible();
  },
};

/** The person's message, under You, in its own box, with its line breaks kept and no Markdown. */
export const FromYou: Story = {
  name: "From You",
  args: { from: "you", text: "Yes, the depot next\n**not** the yard" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("You")).toBeVisible();
    await expect(canvas.getByText(/\*\*not\*\* the yard/)).toBeVisible();
  },
};
