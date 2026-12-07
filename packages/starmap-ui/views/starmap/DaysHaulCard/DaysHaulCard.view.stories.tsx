import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { STORY_DAY, storyClientName } from "../../stories/storyDay";
import { StoryTheme } from "../../stories/StoryTheme";
import { DaysHaulCard } from "./DaysHaulCard.view";

const wrap = STORY_DAY.wrap!;

const meta = {
  title: "Star Map/Day's Haul Card",
  component: DaysHaulCard,
  tags: ["autodocs"],
  args: { wrap, clientName: storyClientName },
  decorators: [
    (Story) => (
      <StoryTheme height={520}>
        <div style={{ padding: 12, width: 280 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof DaysHaulCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An evening's wrap: two tasks done, one moved, one held by another session, the promise kept. */
export const Evening: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("11 XP · 7 ore · 2 tasks done"),
    ).toBeVisible();
    await expect(canvas.getByText(/to Tue 20 Oct/)).toBeVisible();
    await expect(canvas.getByText(/held by kestrel/)).toBeVisible();
    await expect(canvas.getByText("Promise · Kept")).toBeVisible();
  },
};

/** A quiet day: nothing done, moved or held, and no promise to judge. */
export const Quiet: Story = {
  args: {
    wrap: { done: [], moved: [], held: [], promiseKept: null, tomorrow: [] },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("0 XP · 0 ore · 0 tasks done")).toBeVisible();
    await expect(canvas.queryByText("Done")).toBeNull();
  },
};
