import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { STORY_DAY, storyClientName } from "../../stories/storyDay";
import { StoryTheme } from "../../stories/StoryTheme";
import { DayCards } from "./DayCards.view";

const meta = {
  title: "Star Map/Day Cards",
  component: DayCards,
  tags: ["autodocs"],
  args: {
    day: STORY_DAY,
    states: {},
    clientName: storyClientName,
    onScope: fn(),
  },
  decorators: [
    (Story) => (
      <StoryTheme height={520}>
        <div style={{ padding: 12, width: 280 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof DayCards>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The evening: all three buttons, no card open until one is pressed. Picking a task in Today shows its system. */
export const Evening: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(
      canvas.queryByRole("region", { name: "Today's order" }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Today" }));
    await expect(
      canvas.getByRole("region", { name: "Today's order" }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: /Partner webhooks/ }),
    );
    await expect(args.onScope).toHaveBeenCalledWith("kestrel");
    await userEvent.click(canvas.getByRole("button", { name: "Day's haul" }));
    await expect(
      canvas.queryByRole("region", { name: "Today's order" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("region", { name: "Day's haul" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Day's haul" }));
    await expect(
      canvas.queryByRole("region", { name: "Day's haul" }),
    ).toBeNull();
  },
};

/** The morning, before the wrap: Today and Stand-up only. */
export const Morning: Story = {
  args: { day: { ...STORY_DAY, wrap: undefined } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Stand-up" }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Day's haul" }),
    ).toBeNull();
  },
};
