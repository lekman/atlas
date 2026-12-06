import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { OwnAnswer } from "./OwnAnswer";

const meta = {
  title: "Components/Console/Agent Chat/Own Answer",
  tags: ["autodocs"],
  component: OwnAnswer,
  args: { onAnswer: fn() },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <OwnAnswer {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof OwnAnswer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Empty, Answer waits; Enter sends the words, trimmed. */
export const Typed: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Answer" })).toBeDisabled();
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Or answer in your own words" }),
      "  Ask the depot crew first {Enter}",
    );
    await expect(args.onAnswer).toHaveBeenCalledWith(
      "Ask the depot crew first",
    );
  },
};

/** While an answer is on its way, Answer waits. */
export const Sending: Story = {
  args: { pending: true },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Answer" }),
    ).toBeDisabled();
  },
};
