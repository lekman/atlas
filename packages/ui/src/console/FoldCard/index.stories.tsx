import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { FoldCard } from ".";

const meta = {
  title: "Components/Radar Redesign/Fold Card",
  tags: ["autodocs"],
  component: FoldCard,
  args: {
    storage: null,
    title: "Stand-up",
    memoryKey: "atlas.console.storyFold",
    summary: <p>Get the depot export live.</p>,
    children: <p>Ship the depot export, Kestrel Freight</p>,
  },
  render: (args) => (
    <ConsoleComponentFrame width={390}>
      <FoldCard {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof FoldCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** With storage blocked, the card still opens and closes; the choice lasts until the page closes. */
export const StorageBlocked: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Ship the depot export/)).not.toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Expand" }));
    await expect(canvas.getByText(/Ship the depot export/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Collapse" }));
    await expect(canvas.getByText(/Ship the depot export/)).not.toBeVisible();
  },
};
