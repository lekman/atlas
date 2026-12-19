// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { STORY_STATS } from "../../stories/storyStats";
import { StoryTheme } from "../../stories/StoryTheme";
import { SystemCard } from "./SystemCard.view";

const meta = {
  title: "Star Map/System Card",
  component: SystemCard,
  tags: ["autodocs"],
  args: { name: "Halcyon Labs", system: STORY_STATS.systems[0]! },
  decorators: [
    (Story) => (
      <StoryTheme height={140}>
        <div style={{ padding: 12, display: "flex", justifyContent: "center" }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof SystemCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One system's today and week, with its three-day streak. */
export const Halcyon: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("region", { name: "Halcyon Labs stats" }),
    ).toBeVisible();
    await expect(canvas.getByText("3 days")).toBeVisible();
    await expect(canvas.getByText("This week")).toBeVisible();
  },
};

/** A system with nothing done today and no streak: zeros for today, and no flame. */
export const Quiet: Story = {
  args: { name: "Kestrel Freight", system: STORY_STATS.systems[1]! },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/\d+ days?$/)).toBeNull();
    await expect(canvas.getByText(/0 tasks done/)).toBeVisible();
  },
};
