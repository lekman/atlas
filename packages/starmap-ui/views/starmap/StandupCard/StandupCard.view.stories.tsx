import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { STORY_DAY } from "../../stories/storyDay";
import { StoryTheme } from "../../stories/StoryTheme";
import { StandupCard } from "./StandupCard.view";

const standup = STORY_DAY.standup!;

const meta = {
  title: "Star Map/Stand-up Card",
  component: StandupCard,
  tags: ["autodocs"],
  args: { standup },
  decorators: [
    (Story) => (
      <StoryTheme height={460}>
        <div style={{ padding: 12, width: 280 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof StandupCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A confirmed stand-up: the five parts and today's promise. */
export const Confirmed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Intention · Courage")).toBeVisible();
    await expect(canvas.getByText("Promise · Kept")).toBeVisible();
    await expect(canvas.getByText("Promised today")).toBeVisible();
    await expect(canvas.queryByText(/A draft/)).toBeNull();
  },
};

/** A draft the operator has not confirmed says so, and has no promise yet. */
export const Draft: Story = {
  args: {
    standup: {
      ...standup,
      confirmed: false,
      promises: [],
      promiseKept: {
        answer: "No promise",
        evidence: "No promise was recorded for yesterday.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A draft, not yet confirmed.")).toBeVisible();
    await expect(canvas.queryByText("Promised today")).toBeNull();
  },
};
