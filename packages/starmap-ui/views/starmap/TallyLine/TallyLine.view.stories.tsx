import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { TallyLine } from "./TallyLine.view";

const meta = {
  title: "Star Map/Tally Line",
  component: TallyLine,
  tags: ["autodocs"],
  args: { label: "Today", tally: { done: 3, xp: 42, ore: 13 } },
  decorators: [
    (Story) => (
      <StoryTheme height={90}>
        <div style={{ padding: 12, width: 280 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof TallyLine>;

export default meta;
type Story = StoryObj<typeof meta>;

/** XP and ore as figures, each naming its real term in a tooltip, then the tasks done. */
export const Today: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle("XP · value points")).toBeVisible();
    await expect(canvas.getByTitle("Ore · effort points")).toBeVisible();
    await expect(canvas.getByText(/3 tasks done/)).toBeVisible();
  },
};

/** A day's line with its hours after the tally. */
export const WithHours: Story = {
  args: { label: "Last day, Wed 2 Dec", extra: "7.5 hours" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/7\.5 hours/)).toBeVisible();
  },
};
