import {
  sampleTerminalAddress,
  sampleTerminalScreen,
  sampleTranscript,
} from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import type { TerminalSource } from "../agent-view";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentSession, type AgentSessionProps } from ".";
import { SessionState } from "./SessionState";

const meta = {
  title: "Components/Console/Agent Session",
  tags: ["autodocs"],
  component: AgentSession,
  args: {
    agentName: "Field Laptop",
    address: sampleTerminalAddress,
    screen: { text: sampleTerminalScreen, state: "live" },
    chat: { entries: sampleTranscript, state: "live" },
    folder: "/work/depot",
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

/** The session as a chat, at its newest message; a message sent goes out once, and the box clears. */
export const Chat: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("log", { name: "Conversation with Field Laptop" }),
    ).toHaveTextContent("Shall I move the depot alerts next?");
    const box = canvas.getByRole("textbox", {
      name: "A message for Field Laptop",
    });
    await userEvent.type(box, "Yes, the depot next");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledTimes(1);
    await expect(args.onSend).toHaveBeenCalledWith("Yes, the depot next", []);
    await expect(box).toHaveValue("");
  },
};

/** The plain screen, as the Screen switch shows it, scrolled to its prompt. */
export const Screen: Story = {
  args: { source: "screen" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("region", {
        name: "Terminal screen of Field Laptop",
      }),
    ).toHaveTextContent("Shall I move the depot alerts next?");
  },
};

/** A terminal with no Claude transcript, such as a different agent: it falls back to the screen and says why. */
export const NoTranscript: Story = {
  name: "No Transcript",
  args: { source: "screen", noTranscript: true, chat: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(/This terminal has no Claude transcript/),
    ).toBeVisible();
    await expect(
      canvas.getByRole("region", { name: "Terminal screen of Field Laptop" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("log")).toBeNull();
  },
};

/** The header's Screen switch beside the session, as the agent page holds them. */
function WithSwitch(args: AgentSessionProps) {
  const [source, setSource] = useState<TerminalSource>("chat");
  return (
    <ConsoleComponentFrame width={720}>
      <SessionState
        address={args.address}
        state="live"
        source={source}
        onScreen={(on) => setSource(on ? "screen" : "chat")}
      />
      <AgentSession {...args} source={source} />
    </ConsoleComponentFrame>
  );
}

/** The Screen switch swaps the chat for the plain screen, and back. */
export const ToggleScreen: Story = {
  name: "Toggle Screen",
  render: (args) => <WithSwitch {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: "Screen" });
    await expect(canvas.getByRole("log")).toBeVisible();
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("region", { name: "Terminal screen of Field Laptop" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("log")).toBeNull();
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(canvas.getByRole("log")).toBeVisible();
  },
};

/** Before the first read answered. */
export const Waiting: Story = {
  args: { chat: { entries: null, state: "waiting" } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Reading the conversation…"),
    ).toBeVisible();
  },
};

/** The host could not read the transcript: a quiet line with the reason, and the last chat kept. */
export const NotReachable: Story = {
  name: "Not Reachable",
  args: {
    chat: {
      entries: sampleTranscript,
      state: "unreachable",
      reason: "Herdr isn't installed on this computer.",
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(/Herdr isn't installed on this computer/),
    ).toBeVisible();
    await expect(canvas.getByRole("log")).toBeVisible();
  },
};

/** A message on its way: the line under the box says Sending…, and Send sends nothing more. */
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

/** The last message was refused, as when the agent waits on a prompt; the reason sits right under the box. */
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
    await expect(reason.closest("p")?.previousElementSibling).toHaveClass(
      "console-session-line",
    );
  },
};

/**
 * The chat at its end, then a message of several lines: the box grows,
 * the chat above it shrinks, and the chat keeps its newest message in
 * view.
 */
export const KeepsItsEnd: Story = {
  name: "Keeps Its End",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chat = canvas.getByRole("log");
    const fromEnd = () =>
      chat.scrollHeight - chat.scrollTop - chat.clientHeight;
    await waitFor(() => expect(fromEnd()).toBeLessThanOrEqual(1));
    const before = chat.clientHeight;
    await userEvent.type(
      canvas.getByRole("textbox", { name: "A message for Field Laptop" }),
      "One{Shift>}{Enter}{/Shift}two{Shift>}{Enter}{/Shift}three{Shift>}{Enter}{/Shift}four",
    );
    await waitFor(() => expect(chat.clientHeight).toBeLessThan(before));
    await waitFor(() => expect(fromEnd()).toBeLessThanOrEqual(1));
  },
};
