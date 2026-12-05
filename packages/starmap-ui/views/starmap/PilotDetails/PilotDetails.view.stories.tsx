import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import {
  STORY_STATS,
  STORY_STATS_ESTIMATED,
  STORY_STATS_NEW,
} from "../../stories/storyStats";
import { StoryTheme } from "../../stories/StoryTheme";
import { PilotDetails } from "./PilotDetails.view";

const meta = {
  title: "Star Map/Pilot Details",
  component: PilotDetails,
  tags: ["autodocs"],
  args: { pilot: STORY_STATS.pilot, id: "pilot-details" },
  decorators: [
    (Story) => (
      <StoryTheme height={320}>
        <div style={{ padding: 12, width: 280 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof PilotDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The week, the last day with its hours, the yield and the focus. */
export const Ledger: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Last day, Wed 2 Dec")).toBeVisible();
    await expect(canvas.getByText(/7\.5 hours/)).toBeVisible();
    await expect(canvas.queryByText(/estimated/)).toBeNull();
  },
};

/** No last day: one plain line takes the ledger's place. */
export const NoLastDay: Story = {
  args: { pilot: STORY_STATS_NEW.pilot },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("No working day recorded yet."),
    ).toBeVisible();
  },
};

/** Points before 1 November come from estimated sizes, and a short note says so. */
export const Estimated: Story = {
  args: { pilot: STORY_STATS_ESTIMATED.pilot },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Before 1 Nov the points are estimated."),
    ).toBeVisible();
  },
};
