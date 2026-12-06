import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { CallLine } from "./CallLine";

const meta = {
  title: "Components/Console/Agent Chat/Call Line",
  tags: ["autodocs"],
  component: CallLine,
  args: {
    name: "Edit",
    summary: "alerts/depot.toml",
    detail: "3 added, 3 removed",
    state: null,
    open: true,
    controls: "call-detail",
    onToggle: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <div
        className="console-chat-tool"
        data-failed={args.state === "Failed" || undefined}
      >
        <CallLine {...args} />
        {args.open ? (
          <p id={args.controls} className="console-note">
            The call's diff, file or list goes here.
          </p>
        ) : null}
      </div>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof CallLine>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Open, its words its accessible name; a press reports itself. */
export const Open: Story = {
  play: async ({ args, canvasElement }) => {
    const line = within(canvasElement).getByRole("button", {
      name: "Edit · alerts/depot.toml · 3 added, 3 removed",
    });
    await expect(line).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(line);
    await expect(args.onToggle).toHaveBeenCalledOnce();
  },
};

/** Folded: the chevron points right and the line controls nothing on screen. */
export const Folded: Story = {
  args: { open: false },
  play: async ({ canvasElement }) => {
    const line = within(canvasElement).getByRole("button");
    await expect(line).toHaveAttribute("aria-expanded", "false");
    await expect(line).not.toHaveAttribute("aria-controls");
  },
};

/** A failed call says Failed in the error colour. */
export const Failed: Story = {
  args: { state: "Failed" },
};
