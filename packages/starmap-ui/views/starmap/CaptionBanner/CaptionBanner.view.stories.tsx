import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { CaptionBanner } from "./CaptionBanner.view";

const meta = {
  title: "Star Map/Caption Banner",
  component: CaptionBanner,
  tags: ["autodocs"],
  args: {
    frame: {
      caption: {
        text: "Tight beam: Ledger to Depot",
        detail: "message between agents",
      },
      phase: "hold",
      progress: 0.5,
      scale: 1,
      opacity: 1,
    },
  },
  decorators: [
    (Story) => (
      <StoryTheme height={200}>
        <Story />
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof CaptionBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A caption held at full size: the world's words, and the real term a screen reader hears. */
export const Holding: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("status", { name: /message between agents/ }),
    ).toBeVisible();
  },
};
