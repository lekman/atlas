import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamActions } from "./BeamActions";

const meta = {
  title: "Components/Console/Beam/Actions",
  tags: ["autodocs"],
  component: BeamActions,
  args: { ready: true, pending: false, onDismiss: fn(), onCopy: fn() },
  render: (args) => (
    <ConsoleComponentFrame>
      <form onSubmit={(e) => e.preventDefault()}>
        <BeamActions {...args} />
      </form>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Send, Dismiss and Copy reference, all on. */
export const Ready: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
    await expect(args.onDismiss).toHaveBeenCalled();
  },
};

/** An answer on its way: Dismiss waits. */
export const Pending: Story = {
  args: { pending: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
    await expect(args.onDismiss).not.toHaveBeenCalled();
  },
};

/** No answer yet, and no Dismiss or Copy reference given. */
export const NotReady: Story = {
  name: "Not Ready",
  args: { ready: false, onDismiss: undefined, onCopy: undefined },
};
