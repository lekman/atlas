import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { HerdrAskNote } from "./HerdrAskNote";

const meta = {
  title: "Components/Console/Beam/Herdr Ask Note",
  tags: ["autodocs"],
  component: HerdrAskNote,
  args: { herdr: { address: "server/t8", mode: "question" } },
  render: (args) => (
    <ConsoleComponentFrame>
      <HerdrAskNote {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof HerdrAskNote>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Paused mid-turn on a question. */
export const Question: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/goes into its prompt/)).toBeVisible();
  },
};

/** A turn that ended in a holding pattern, with what it hands the reader. */
export const Holding: Story = {
  args: {
    herdr: {
      address: "server/t8",
      mode: "holding",
      items: ["Approve the depot cut-over", "Name the support system"],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("list", { name: "What it hands you" }),
    ).toBeVisible();
  },
};

/** A permission prompt, answered only in its terminal. */
export const Permission: Story = {
  args: { herdr: { address: "server/t8", mode: "permission" } },
};
