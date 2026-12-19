// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { sampleSlashCommands } from "@atlas/fixtures";

import { SessionInput } from "../AgentSession/SessionInput";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { ShortcutsPanel, type ShortcutsPanelProps } from ".";

const meta = {
  title: "Components/Console/Shortcuts Panel",
  tags: ["autodocs"],
  component: ShortcutsPanel,
  args: { onPick: fn() },
  render: (args) => (
    <ConsoleComponentFrame width={300}>
      <ShortcutsPanel {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ShortcutsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The default list, when the configuration names no shortcuts: two columns of plain labels with each command under it. */
export const DefaultList: Story = {
  name: "Default List",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole("button");
    await expect(buttons).toHaveLength(8);
    await expect(buttons[0]).toHaveAccessibleName("Commit /git:commit");
    const [first, second] = buttons.map((b) => b.getBoundingClientRect());
    await expect(second!.top).toBe(first!.top);
    await expect(first!.height).toBeGreaterThanOrEqual(44);
  },
};

/** A list from the configuration's `shortcuts`. */
export const CustomList: Story = {
  name: "Custom List",
  args: {
    shortcuts: [
      { label: "Depot check", command: "/depot-check" },
      { label: "Compact", command: "/compact" },
      { label: "Cost", command: "/cost" },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole("button")).toHaveLength(3);
  },
};

/** The terminal lacks one command: its shortcut stays, dimmed, and says why; pressing it does nothing. */
export const Unavailable: Story = {
  args: { commands: sampleSlashCommands },
  play: async ({ canvasElement, args }) => {
    const restart = within(canvasElement).getByRole("button", {
      name: /Restart sessions/,
    });
    await expect(restart).toHaveAttribute("aria-disabled", "true");
    await expect(restart).toHaveAccessibleDescription(
      "/commander:restart isn't installed for this agent.",
    );
    await userEvent.click(restart);
    await expect(args.onPick).not.toHaveBeenCalled();
  },
};

/** The panel beside a send box, as on the agent page. */
function WithBox(props: ShortcutsPanelProps) {
  const [draft, setDraft] = useState<{ text: string; key: number } | null>(
    null,
  );
  return (
    <>
      <SessionInput agentName="Field Laptop" onSend={fn()} draft={draft} />
      <ShortcutsPanel
        {...props}
        onPick={(text) => setDraft((d) => ({ text, key: (d?.key ?? 0) + 1 }))}
      />
    </>
  );
}

/** Pressing a shortcut fills the send box with its command, the caret after it, and sends nothing. */
export const FillsTheBox: Story = {
  name: "Fills the Box",
  render: (args) => (
    <ConsoleComponentFrame>
      <WithBox {...args} />
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Next task/ }));
    const box = canvas.getByRole("textbox", {
      name: "A message for Field Laptop",
    }) as HTMLTextAreaElement;
    await waitFor(() => expect(box).toHaveValue("/planner:next "));
    await expect(box).toHaveFocus();
    await expect(box.selectionStart).toBe(box.value.length);
  },
};
