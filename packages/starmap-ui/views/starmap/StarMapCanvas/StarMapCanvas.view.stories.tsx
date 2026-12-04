import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StarMapCanvas } from "./StarMapCanvas.view";

const meta = {
  title: "Star Map/Star Map Canvas",
  component: StarMapCanvas,
  tags: ["autodocs"],
  args: {
    canvasRef: { current: null },
    label: "Star map of agents and their work",
    onPoint: fn(),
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

/** The bare surface: a named picture that reports the point a click lands on. */
export const ReportsClicks: Story = {
  play: async ({ canvas, args }) => {
    const picture = canvas.getByRole("img", {
      name: "Star map of agents and their work",
    });
    await userEvent.click(picture);
    await expect(args.onPoint).toHaveBeenCalled();
  },
};
