import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { BeamDecision } from "./BeamDecision.view";

const meta = {
  title: "Star Map/Beam Decision",
  component: BeamDecision,
  tags: ["autodocs"],
  args: { options: ["Approve", "Reject"], pending: false, onSend: fn() },
  decorators: [
    (Story) => (
      <StoryTheme height={120}>
        <div style={{ padding: 12 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof BeamDecision>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A permission prompt: Approve sends at once, with no answer box. */
export const Decide: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Approve" }));
    await expect(args.onSend).toHaveBeenCalledWith("Approve");
  },
};

/** While the answer is on its way, both buttons wait. */
export const Sending: Story = {
  args: { pending: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Reject" })).toBeDisabled();
  },
};
