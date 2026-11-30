import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { OpenComms } from "./OpenComms.view";

const meta = {
  title: "Star Map/Open Comms",
  component: OpenComms,
  tags: ["autodocs"],
  args: { on: false, onChange: fn() },
  decorators: [
    (Story) => (
      <StoryTheme height={60}>
        <div style={{ padding: 12 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof OpenComms>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Off: ticking it asks for the oldest beam to open by itself. */
export const Off: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Open comms" }));
    await expect(args.onChange).toHaveBeenCalledWith(true);
  },
};

/** On: beams open one after another as each is answered. */
export const On: Story = {
  args: { on: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "Open comms" }),
    ).toBeChecked();
  },
};
