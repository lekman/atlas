import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { QuestionOption } from "./QuestionOption";

const meta = {
  title: "Components/Console/Agent Chat/Question Option",
  tags: ["autodocs"],
  component: QuestionOption,
  args: {
    option: {
      label: "depot-new (Recommended)",
      title: "depot-new",
      description: "An empty queue on the same gates.",
      recommended: true,
    },
    chosen: false,
    answered: false,
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <QuestionOption {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof QuestionOption>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A button while the terminal waits, named by everything it shows: the label, the mark and what it means. */
export const Button: Story = {
  args: { onPick: fn() },
  play: async ({ args, canvasElement }) => {
    const button = within(canvasElement).getByRole("button", {
      name: /^depot-new\s*Recommended\s*An empty queue/,
    });
    await userEvent.click(button);
    await expect(args.onPick).toHaveBeenCalled();
  },
};

/** While an answer is on its way, the button waits. */
export const Sending: Story = {
  args: { onPick: fn(), pending: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button")).toBeDisabled();
  },
};

/** The choice an answer took, marked Chosen in words. */
export const Chosen: Story = {
  args: { chosen: true, answered: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Chosen")).toBeVisible();
  },
};

/** A choice the answer did not take, dimmed. */
export const NotChosen: Story = {
  name: "Not Chosen",
  args: {
    answered: true,
    option: {
      label: "yard-new",
      title: "yard-new",
      description: "Shares a queue with the yard alerts.",
      recommended: false,
    },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("[data-dimmed]")).not.toBeNull();
  },
};
