import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { TriageButton } from "./TriageButton";

const meta = {
  title: "Components/Console/Missions List/Triage Button",
  tags: ["autodocs"],
  component: TriageButton,
  args: { triage: "send", ungraded: 3, onTriage: fn() },
  render: (args) => (
    <ConsoleComponentFrame>
      <TriageButton {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof TriageButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Ready to ask Commander, with the ungraded count. */
export const Send: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /Triage 3/ }));
    await expect(args.onTriage).toHaveBeenCalled();
  },
};

/** Waiting for Commander: it spins, and a click does nothing. */
export const Pending: Story = {
  args: { triage: "pending" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /Triage 3/ }));
    await expect(args.onTriage).not.toHaveBeenCalled();
  },
};

/** Commander's suggestions are in; a click opens the Triage pane. */
export const Ready: Story = { args: { triage: "ready" } };

/** Every open task is graded, so there is nothing to triage. */
export const NothingToTriage: Story = {
  name: "Nothing to Triage",
  args: { triage: "none", ungraded: 0 },
};

/** The last triage got no answer in time: a red dot, a press asks again, and Cancel stops waiting. */
export const Failed: Story = {
  args: { triage: "failed", ungraded: 83, onTriageCancel: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: /press to try again/ });
    await userEvent.click(button);
    await expect(args.onTriage).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(args.onTriageCancel).toHaveBeenCalled();
  },
};
