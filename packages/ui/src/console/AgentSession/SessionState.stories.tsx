import { sampleTerminalAddress } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SessionState } from "./SessionState";

const meta = {
  title: "Components/Console/Session State",
  tags: ["autodocs"],
  component: SessionState,
  args: { address: sampleTerminalAddress, state: "live" },
  render: (args) => (
    <ConsoleComponentFrame>
      <SessionState {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SessionState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The screen reads on time: the address and Live with its dot. */
export const Live: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(sampleTerminalAddress)).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("Live");
  },
};

/** Before the first read answered. */
export const Waiting: Story = { args: { state: "waiting" } };

/** The chat before its first read answered: it names the conversation, not the screen. */
export const WaitingForTheChat: Story = {
  name: "Waiting for the Chat",
  args: { state: "waiting", source: "chat" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      "Reading the conversation…",
    );
  },
};

/** The last read failed. */
export const NotReachable: Story = {
  name: "Not Reachable",
  args: { state: "unreachable" },
};

/** The chat shows, and the Screen switch is off; pressing it asks for the plain screen. */
export const ScreenSwitch: Story = {
  name: "Screen Switch",
  args: { source: "chat", onScreen: fn() },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", {
      name: "Screen",
    });
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button);
    await expect(args.onScreen).toHaveBeenCalledWith(true);
  },
};
