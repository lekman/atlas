import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { MapLegend } from "./MapLegend.view";

const meta = {
  title: "Star Map/Map Legend",
  component: MapLegend,
  tags: ["autodocs"],
  args: {
    marks: {
      message: "#66e0ff",
      working: "#5dffa0",
      waiting: "#ffb340",
      outside: "#b48cff",
      transit: "#c8d2e0",
    },
  },
  decorators: [
    (Story) => (
      <StoryTheme height={260}>
        <div style={{ padding: 12, width: 300 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof MapLegend>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The five marks, and the key from the world's words to the real terms. */
export const Marks: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Waiting on you")).toBeVisible();
    await expect(canvas.getByText("workstream")).toBeVisible();
  },
};
