import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { STORY_STATS, STORY_STATS_NEW } from "../../stories/storyStats";
import { StoryTheme } from "../../stories/StoryTheme";
import { PilotCard } from "./PilotCard.view";

const meta = {
  title: "Star Map/Pilot Card",
  component: PilotCard,
  tags: ["autodocs"],
  args: {
    pilot: STORY_STATS.pilot,
    expanded: false,
    onExpand: fn(),
    still: false,
  },
  decorators: [
    (Story) => (
      <StoryTheme height={420}>
        <div style={{ padding: 12, display: "flex", justifyContent: "center" }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof PilotCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Collapsed: the level, the XP bar, today's tally and the streak; Details asks to open it. */
export const Collapsed: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText("Level 7")).toBeVisible();
    await expect(
      canvas.getByRole("progressbar", { name: "XP to level 8" }),
    ).toHaveAttribute("aria-valuetext", "1,340 of 1,600 XP");
    await expect(canvas.getByText("5 days")).toBeVisible();
    const details = canvas.getByRole("button", { name: "Details" });
    await expect(details).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(details);
    await expect(args.onExpand).toHaveBeenCalledWith(true);
  },
};

/** Expanded: the week, the last day's ledger, and the yield and the focus, each over its 30-day average on a line of its own. */
export const Expanded: Story = {
  args: { expanded: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Details" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText("This week")).toBeVisible();
    await expect(canvas.getByText("Last day, Wed 2 Dec")).toBeVisible();
    await expect(canvas.getByText("10.7 XP per hour")).toBeVisible();
    await expect(
      canvas.getByText("30-day average 9.2 XP per hour"),
    ).toBeVisible();
    await expect(canvas.getByText("73% outside meetings")).toBeVisible();
    await expect(
      canvas.getByText("30-day average 65% outside meetings"),
    ).toBeVisible();
  },
};

/** A first day: no last day yet and no readings, said in words rather than shown as zeros. */
export const NoLastDay: Story = {
  args: { pilot: STORY_STATS_NEW.pilot, expanded: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("No working day recorded yet."),
    ).toBeVisible();
    await expect(canvas.getAllByText("No reading")).toHaveLength(2);
    await expect(canvas.getByText("1 day")).toBeVisible();
  },
};

/** No streak: nothing done yesterday, so no flame and no days show. */
export const NoStreak: Story = {
  args: { pilot: { ...STORY_STATS.pilot, streak: 0 } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/\d+ days?$/)).toBeNull();
  },
};
