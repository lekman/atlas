// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { STORY_BEAMS } from "../../stories/storyBeams";
import { StoryTheme } from "../../stories/StoryTheme";
import { BeamPager } from "./BeamPager.view";

const meta = {
  title: "Star Map/Beam Pager",
  component: BeamPager,
  tags: ["autodocs"],
  args: { beams: STORY_BEAMS, current: STORY_BEAMS[0]!.key, onSelect: fn() },
  decorators: [
    (Story) => (
      <StoryTheme height={60}>
        <div style={{ display: "flex", padding: 12 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof BeamPager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The first beam: previous stops at the end, next moves on. */
export const First: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText("1 of 3")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Previous beam" }),
    ).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Next beam" }));
    await expect(args.onSelect).toHaveBeenCalledWith(STORY_BEAMS[1]!.key);
  },
};

/** The last beam: next stops at the end. */
export const Last: Story = {
  args: { current: STORY_BEAMS[2]!.key },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Next beam" }),
    ).toBeDisabled();
  },
};
