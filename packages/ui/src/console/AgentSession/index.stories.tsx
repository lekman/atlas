import { sampleTerminalAddress, sampleTerminalScreen } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentSession } from ".";

const meta = {
  title: "Components/Console/Agent Session",
  tags: ["autodocs"],
  component: AgentSession,
  args: {
    agentName: "Field Laptop",
    address: sampleTerminalAddress,
    screen: { text: sampleTerminalScreen, state: "live" },
    onSend: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <AgentSession {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentSession>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The live screen, scrolled to its prompt; a message sent goes out once, and the box clears. */
export const Live: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("region", { name: "Terminal screen of Field Laptop" }),
    ).toHaveTextContent("Shall I move the depot alerts next?");
    const box = canvas.getByRole("textbox", {
      name: "A message for Field Laptop",
    });
    await userEvent.type(box, "Yes, the depot next");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledTimes(1);
    await expect(args.onSend).toHaveBeenCalledWith("Yes, the depot next");
    await expect(box).toHaveValue("");
  },
};

/** Before the first read answered. */
export const Waiting: Story = {
  args: { screen: { text: null, state: "waiting" } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("No screen read yet."),
    ).toBeVisible();
  },
};

/** The host could not read the terminal: a quiet line with the reason, and the last screen kept. */
export const NotReachable: Story = {
  name: "Not Reachable",
  args: {
    screen: {
      text: sampleTerminalScreen,
      state: "unreachable",
      reason: "Herdr isn't installed on this computer.",
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(/Herdr isn't installed on this computer/),
    ).toBeVisible();
  },
};

/** A message on its way: the line above the box says Sending…, and Send sends nothing more. */
export const Sending: Story = {
  args: { pending: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Sending…")).toBeVisible();
    await userEvent.type(
      canvas.getByRole("textbox", { name: "A message for Field Laptop" }),
      "And the yard",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).not.toHaveBeenCalled();
  },
};

/** The last message was refused, as when the agent waits on a prompt; the reason sits right above the box. */
export const Refused: Story = {
  args: {
    result: {
      tone: "bad",
      text: "Not sent: server/t8 waits on a prompt; answer it from Beam, so Enter does not pick a choice by mistake.",
    },
  },
  play: async ({ canvasElement }) => {
    const reason = within(canvasElement).getByText(
      /^Not sent: server\/t8 waits on a prompt/,
    );
    await expect(reason).toBeVisible();
    await expect(reason.nextElementSibling).toHaveClass("console-session-line");
  },
};

/**
 * A long screen at its end, then a message of several lines: the box
 * grows, the screen above it shrinks, and the screen keeps its last line
 * in view.
 */
export const KeepsItsEnd: Story = {
  name: "Keeps Its End",
  args: {
    screen: {
      text: Array.from({ length: 4 }, () => sampleTerminalScreen).join("\n"),
      state: "live",
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const screen = canvas.getByRole("region", {
      name: "Terminal screen of Field Laptop",
    });
    const fromEnd = () =>
      screen.scrollHeight - screen.scrollTop - screen.clientHeight;
    await waitFor(() => expect(fromEnd()).toBeLessThanOrEqual(1));
    const before = screen.clientHeight;
    await userEvent.type(
      canvas.getByRole("textbox", { name: "A message for Field Laptop" }),
      "One{Shift>}{Enter}{/Shift}two{Shift>}{Enter}{/Shift}three{Shift>}{Enter}{/Shift}four",
    );
    await waitFor(() => expect(screen.clientHeight).toBeLessThan(before));
    await waitFor(() => expect(fromEnd()).toBeLessThanOrEqual(1));
  },
};
