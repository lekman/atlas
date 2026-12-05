import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SessionInput } from "./SessionInput";

const meta = {
  title: "Components/Console/Session Input",
  tags: ["autodocs"],
  component: SessionInput,
  args: { agentName: "Field Laptop", onSend: fn(async () => true) },
  render: (args) => (
    <ConsoleComponentFrame>
      <SessionInput {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SessionInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The box for the stories' agent, as a screen reader names it. */
const boxOf = (canvasElement: HTMLElement) =>
  within(canvasElement).getByRole("textbox", {
    name: "A message for Field Laptop",
  });

/** Enter sends the message, and the box clears once it went; the hint says which keys do what. */
export const EnterSends: Story = {
  name: "Enter Sends",
  play: async ({ canvasElement, args }) => {
    const box = boxOf(canvasElement);
    await expect(box).toHaveAccessibleDescription(
      /Enter sends; Shift\+Enter starts a new line/,
    );
    await userEvent.type(box, "Check the yard dashboard{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith("Check the yard dashboard");
    await waitFor(() => expect(box).toHaveValue(""));
  },
};

/** Shift+Enter adds a line and sends nothing; the message of two lines then goes as one. */
export const ShiftEnterAddsALine: Story = {
  name: "Shift Enter Adds a Line",
  play: async ({ canvasElement, args }) => {
    const box = boxOf(canvasElement);
    const oneLine = box.getBoundingClientRect().height;
    await userEvent.type(box, "Move the depot next{Shift>}{Enter}{/Shift}");
    await userEvent.type(box, "then the yard");
    await expect(args.onSend).not.toHaveBeenCalled();
    await expect(box).toHaveValue("Move the depot next\nthen the yard");
    await expect(box.getBoundingClientRect().height).toBeGreaterThan(oneLine);
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Send" }),
    );
    await expect(args.onSend).toHaveBeenCalledWith(
      "Move the depot next\nthen the yard",
    );
  },
};

/** The box grows with its text up to five lines, then scrolls. */
export const LongMessage: Story = {
  name: "Long Message",
  play: async ({ canvasElement }) => {
    const box = boxOf(canvasElement);
    await userEvent.type(
      box,
      Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join(
        "{Shift>}{Enter}{/Shift}",
      ),
    );
    await expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
    await expect(box.getBoundingClientRect().height).toBeLessThan(
      5 * 1.4 * 13 + 24,
    );
  },
};

/** The Send button sends, by mouse or a tap; an empty box sends nothing. */
export const SendButton: Story = {
  name: "Send Button",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole("button", { name: "Send" });
    await userEvent.click(send);
    await expect(args.onSend).not.toHaveBeenCalled();
    await userEvent.type(boxOf(canvasElement), "Go ahead");
    await userEvent.pointer({ keys: "[TouchA]", target: send });
    await expect(args.onSend).toHaveBeenCalledWith("Go ahead");
  },
};

/** While the message is on its way the line above the box says Sending…, and Send waits. */
export const Sending: Story = {
  args: { onSend: fn(() => new Promise<boolean>(() => {})) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(boxOf(canvasElement), "Go ahead{Enter}");
    await expect(canvas.getByRole("status")).toHaveTextContent("Sending…");
    await expect(canvas.getByRole("button", { name: "Send" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  },
};

/** The message was sent. */
export const Sent: Story = {
  args: { result: { tone: "ok", text: "Sent to server/t8." } },
};

/** A refused message stays in the box, and the line above it says why. */
export const Refused: Story = {
  args: {
    onSend: fn(async () => false),
    result: {
      tone: "bad",
      text: "Not sent: server/t8 waits on a prompt; answer it from Beam, so Enter does not pick a choice by mistake.",
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      /^Not sent: server\/t8 waits on a prompt/,
    );
    await userEvent.type(box, "Move the depot next{Enter}");
    await expect(args.onSend).toHaveBeenCalledWith("Move the depot next");
    await expect(box).toHaveValue("Move the depot next");
  },
};

/**
 * A caller that gives no `pending`: while the first message is on its way,
 * Send waits and a second press sends nothing; once it went, the box clears.
 */
export const SendsOnce: Story = {
  name: "Sends Once",
  args: {
    onSend: fn(
      () => new Promise<boolean>((done) => setTimeout(() => done(true), 300)),
    ),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const box = boxOf(canvasElement);
    const send = canvas.getByRole("button", { name: "Send" });
    await userEvent.type(box, "Move the depot next");
    await userEvent.dblClick(send);
    await userEvent.keyboard("{Enter}");
    await expect(send).toHaveAttribute("aria-disabled", "true");
    await expect(args.onSend).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(box).toHaveValue(""));
  },
};
