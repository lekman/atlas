import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { StarMapCanvas } from "./StarMapCanvas.view";

const meta = {
  title: "Star Map/Star Map Canvas",
  component: StarMapCanvas,
  tags: ["autodocs"],
  args: {
    canvasRef: { current: null },
    label: "Star map of agents and their work",
  },
  decorators: [
    (Story) => (
      <div style={{ width: 320, height: 180, background: "#060a12" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StarMapCanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The bare surface: a named picture with a hand for a cursor, which the page does not scroll or zoom under. */
export const ReadyToGrab: Story = {
  play: async ({ canvas }) => {
    const picture = canvas.getByRole("img", {
      name: "Star map of agents and their work",
    });
    const style = getComputedStyle(picture);
    await expect(style.cursor).toBe("grab");
    await expect(style.touchAction).toBe("none");
  },
};
