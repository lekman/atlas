import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { holdingTerminal, questionTerminal } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { HerdrWait } from ".";

const meta = {
  title: "Components/Console/Herdr Wait",
  tags: ["autodocs"],
  component: HerdrWait,
  args: { terminal: holdingTerminal },
  render: (args) => (
    <ConsoleComponentFrame>
      <HerdrWait {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof HerdrWait>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A holding pattern: the turn is over and the last message hands the reader a To do list. */
export const Holding: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Holding pattern · To do")).toBeVisible();
    await expect(canvas.getByRole("list", { name: "To do" })).toBeVisible();
  },
};

/** A question mid-turn, with its choices as Herdr read them. */
export const Question: Story = {
  args: { terminal: questionTerminal },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("list", { name: "Choices" }),
    ).toBeVisible();
  },
};
