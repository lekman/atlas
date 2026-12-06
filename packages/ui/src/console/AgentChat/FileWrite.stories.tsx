import { sampleFileCalls } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ChatItems } from "../chat-items";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { FileWrite } from "./FileWrite";

/** The sample Write call as the chat reads it, from the session's folder. */
const write = (() => {
  const item = ChatItems.from(sampleFileCalls, "/work/depot").find(
    (i) => i.kind === "write",
  );
  if (item?.kind !== "write") throw new Error("No write");
  return item;
})();

const meta = {
  title: "Components/Console/Agent Chat/File Write",
  tags: ["autodocs"],
  component: FileWrite,
  args: write,
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <FileWrite {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof FileWrite>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A long file: its first thirty lines, coloured as TOML, and Show all for the rest. */
export const LongFile: Story = {
  name: "Long File",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Write · alerts/routes.toml · 42 lines",
      }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      canvasElement.querySelector('.console-chat-code[data-language="toml"]'),
    ).not.toBeNull();
    await expect(canvas.queryByText(/fallback/)).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Show all (12 more lines)" }),
    );
    await expect(canvas.getByText(/fallback/)).toBeVisible();
  },
};

/** A file the host cut short: its line counts the lines sent, and a note says only its start shows. */
export const CutShort: Story = {
  name: "Cut Short",
  args: { cut: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Write · alerts/routes.toml · first 42 lines",
      }),
    ).toBeVisible();
    await expect(
      canvas.getByText(/This file is too long to send whole/),
    ).toBeVisible();
  },
};

/** A short file in a language the chat does not colour: plain text, and no Show all. */
export const ShortPlainFile: Story = {
  name: "Short Plain File",
  args: {
    path: "alerts/OWNERS",
    content: "depot-desk\nyard-desk\n",
    language: null,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Write · alerts/OWNERS · 2 lines" }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: /^Show all/ }),
    ).toBeNull();
  },
};

/** Thirty lines, each ending in a newline: exactly the fold's size, so no Show all for the empty end. */
export const ThirtyLines: Story = {
  name: "Thirty Lines",
  args: {
    path: "alerts/gates.txt",
    content: Array.from({ length: 30 }, (_, i) => `gate ${i + 1}\n`).join(""),
    language: null,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Write · alerts/gates.txt · 30 lines",
      }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: /^Show all/ }),
    ).toBeNull();
  },
};

/** A failed write: Failed on its line, and the error under the content it tried to write. */
export const Failed: Story = {
  args: {
    path: "alerts/OWNERS",
    content: "depot-desk",
    language: null,
    failed: true,
    output: "File has not been read yet. Read it first before writing to it.",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(/has not been read yet/),
    ).toBeVisible();
  },
};
