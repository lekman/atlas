// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { InputControls } from "./InputControls";

const meta = {
  title: "Components/Console/Agent Session/Input Controls",
  tags: ["autodocs"],
  component: InputControls,
  args: { slashOpen: false, onSlash: fn(), onFiles: fn(), sendWaits: false },
  render: (args) => (
    <ConsoleComponentFrame>
      <form
        className="console-session-line"
        onSubmit={(e) => e.preventDefault()}
      >
        <InputControls {...args} />
      </form>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof InputControls>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The three controls in order, each named in plain words and at least 44 px square. */
export const Controls: Story = {
  play: async ({ canvasElement, args }) => {
    const buttons = within(canvasElement).getAllByRole("button");
    await expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Slash commands",
      "Attach files",
      "Send",
    ]);
    for (const button of buttons) {
      const box = button.getBoundingClientRect();
      await expect(box.width).toBeGreaterThanOrEqual(44);
      await expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await userEvent.click(buttons[0]!);
    await expect(args.onSlash).toHaveBeenCalled();
  },
};

/** Send waits: nothing to send, or a message on its way. */
export const SendWaits: Story = {
  name: "Send Waits",
  args: { sendWaits: true },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Send" }),
    ).toHaveAttribute("aria-disabled", "true");
  },
};
