import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AttachedFiles } from "./AttachedFiles";

const meta = {
  title: "Components/Console/Agent Session/Attached Files",
  tags: ["autodocs"],
  component: AttachedFiles,
  args: {
    files: [
      { name: "yard-routes.csv", size: 14 * 1024 },
      { name: "gate-4.png", size: 2.4 * 1024 * 1024 },
    ],
    onRemove: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <AttachedFiles {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AttachedFiles>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two files as chips, each with its size; the button on a chip takes that file off. */
export const TwoFiles: Story = {
  name: "Two Files",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("2.4 MB")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove gate-4.png" }),
    );
    await expect(args.onRemove).toHaveBeenCalledWith(1);
  },
};
