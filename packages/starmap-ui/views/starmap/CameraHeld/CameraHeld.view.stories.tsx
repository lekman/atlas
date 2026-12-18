import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { CameraHeld } from "./CameraHeld.view";

const meta = {
  title: "Star Map/Camera Held",
  component: CameraHeld,
  tags: ["autodocs"],
  args: { onAuto: fn() },
  decorators: [
    (Story) => (
      <StoryTheme height={120}>
        <div style={{ padding: 12, width: 300 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof CameraHeld>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The camera stays where the reader moved it; Camera on auto hands it back in one press. */
export const Held: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Camera held where you moved it.",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Camera on auto" }),
    );
    await expect(args.onAuto).toHaveBeenCalledTimes(1);
  },
};

/** Without a way to hand the camera back, the line stands alone. */
export const WithoutButton: Story = {
  args: { onAuto: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
