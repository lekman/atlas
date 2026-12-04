import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { StreakMark } from "./StreakMark.view";

const meta = {
  title: "Star Map/Streak Mark",
  component: StreakMark,
  tags: ["autodocs"],
  args: { days: 5 },
  decorators: [
    (Story) => (
      <StoryTheme height={60}>
        <div style={{ padding: 12 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof StreakMark>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Five days in a row: the flame and "5 days", and the full meaning for a screen reader. */
export const FiveDays: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("5 days")).toBeVisible();
    await expect(
      canvas.getByText("in a row with a task done", { exact: false }),
    ).toBeInTheDocument();
  },
};

/** The first day already shows, as "1 day". */
export const OneDay: Story = {
  args: { days: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 day")).toBeVisible();
  },
};
