// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { InputStatus } from "./InputStatus";

/** A turn that started a set time before the story opened. */
const startedAgo = (seconds: number) => {
  const start = Date.now() - seconds * 1000;
  return {
    startedAt: new Date(start).toISOString(),
    lastAt: new Date(start + 42_000).toISOString(),
    tokens: 266_500,
  };
};

/** The status line with a turn made as it first draws, so the time it shows does not depend on when the stories loaded. */
function Fresh(props: Parameters<typeof InputStatus>[0]) {
  const [turn] = useState(() => startedAgo(911));
  return <InputStatus {...props} turn={turn} />;
}

/** Called when the held story's Retry submits its form. */
const retried = fn();

const meta = {
  title: "Components/Console/Agent Session/Input Status",
  tags: ["autodocs"],
  component: InputStatus,
  args: { sending: false, result: null },
  render: (args) => (
    <ConsoleComponentFrame>
      <Fresh {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof InputStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The agent works: the time since its turn started counts up each second, beside the turn's output tokens. */
export const Working: Story = {
  args: { working: true },
  play: async ({ canvasElement }) => {
    const line = canvasElement.querySelector(".console-session-stats")!;
    await expect(line).toHaveTextContent(/^15m 1\ds · ↓ 266\.5k tokens$/);
    const first = line.textContent;
    await waitFor(() => expect(line.textContent).not.toBe(first), {
      timeout: 2500,
    });
  },
};

/** The agent is idle: how long its last turn took, and its tokens; nothing ticks. */
export const Idle: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector(".console-session-stats"),
    ).toHaveTextContent("42s · ↓ 266.5k tokens");
  },
};

/** A message on its way takes the line's place, in the live region. */
export const Sending: Story = {
  args: { sending: true, working: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      "Sending…",
    );
    await expect(
      canvasElement.querySelector(".console-session-stats"),
    ).toBeNull();
  },
};

/** A refusal takes the line's place too, in the error colour. */
export const Refused: Story = {
  args: {
    result: {
      tone: "bad",
      text: "Not sent: server/t8 waits on a prompt; answer it from Beam.",
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      /^Not sent: server\/t8 waits on a prompt/,
    );
  },
};

/** Herdr held the message because someone is typing in that terminal: amber, nothing went, and Retry submits the send box again. */
export const HeldWhileSomeoneTypes: Story = {
  args: {
    result: {
      tone: "wait",
      text: "Waiting: someone is typing in that terminal. Nothing was sent; press Retry when they stop.",
    },
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <form
        aria-label="Send box"
        onSubmit={(event) => {
          event.preventDefault();
          retried();
        }}
      >
        <Fresh {...args} />
      </form>
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      /^Waiting: someone is typing in that terminal/,
    );
    await userEvent.click(canvas.getByRole("button", { name: "Retry" }));
    await expect(retried).toHaveBeenCalledTimes(1);
  },
};
