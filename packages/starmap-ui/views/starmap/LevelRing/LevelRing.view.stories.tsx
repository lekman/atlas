import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { LevelRing } from "./LevelRing.view";

const meta = {
  title: "Star Map/Level Ring",
  component: LevelRing,
  tags: ["autodocs"],
  args: { share: 0.35, still: true },
  decorators: [
    (Story) => (
      <StoryTheme height={90}>
        <div style={{ padding: 12 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof LevelRing>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A third of the level done: the ticks from the top clockwise are lit, the rest faint. */
export const ThirdDone: Story = {
  play: async ({ canvasElement }) => {
    const lit = [...canvasElement.querySelectorAll("line")].filter(
      (line) => line.getAttribute("stroke") === "var(--hud-stroke)",
    );
    await expect(lit).toHaveLength(17);
  },
};

/** A level just begun: no tick is lit, so an empty ring never reads as progress. */
export const JustBegun: Story = {
  args: { share: 0 },
  play: async ({ canvasElement }) => {
    const lit = [...canvasElement.querySelectorAll("line")].filter(
      (line) => line.getAttribute("stroke") === "var(--hud-stroke)",
    );
    await expect(lit).toHaveLength(0);
  },
};
