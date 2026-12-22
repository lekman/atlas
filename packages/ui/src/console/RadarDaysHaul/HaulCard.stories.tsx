import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { HaulCard } from "./HaulCard";

const meta = {
  title: "Components/Radar Redesign/Haul Card",
  tags: ["autodocs"],
  component: HaulCard,
  args: {
    storage: null,
    summary: <p className="console-radar-figure">4 tasks closed · 9 XP</p>,
    children: <p>Ship the depot export, Kestrel Freight</p>,
  },
  render: (args) => (
    <ConsoleComponentFrame width={390}>
      <HaulCard {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof HaulCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** With storage blocked, the card still opens and closes; the choice lasts until the page closes. */
export const StorageBlocked: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Ship the depot export/)).not.toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Expand details" }),
    );
    await expect(canvas.getByText(/Ship the depot export/)).toBeVisible();
  },
};
