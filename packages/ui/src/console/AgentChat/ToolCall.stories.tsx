import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { ToolCall } from "./ToolCall";

/** Forty lines of alerts, more than the call shows before Show all. */
const longOutput = Array.from(
  { length: 40 },
  (_, i) => `yard-old  alert-${String(i + 1).padStart(2, "0")}  ok`,
).join("\n");

const meta = {
  title: "Components/Console/Agent Chat/Tool Call",
  tags: ["autodocs"],
  component: ToolCall,
  args: {
    name: "Bash",
    summary: "List the alert queues",
    input: JSON.stringify({ command: "alerts queues --list" }, null, 2),
    output: "depot-old    3 alerts\nyard-new     0 alerts",
    failed: false,
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <ToolCall {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ToolCall>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Folded to one line, the tool and what it does; a click opens its input and output, and another folds it. */
export const Folded: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const line = canvas.getByRole("button", {
      name: "Bash · List the alert queues",
    });
    await expect(line).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByText("Output")).toBeNull();
    await userEvent.click(line);
    await expect(line).toHaveAttribute("aria-expanded", "true");
    await expect(
      canvas.getByText(/"command": "alerts queues --list"/),
    ).toBeVisible();
    await expect(canvas.getByText(/depot-old\s+3 alerts/)).toBeVisible();
    await userEvent.click(line);
    await expect(canvas.queryByText("Output")).toBeNull();
  },
};

/** Open: the call's input as JSON and its output, both in the monospace face. */
export const Open: Story = {
  args: { startOpen: true },
};

/** A long output shows its first lines and Show all, which shows the rest. */
export const LongOutput: Story = {
  name: "Long Output",
  args: {
    summary: "Show every alert on yard-old",
    output: longOutput,
    startOpen: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText(/alert-40/)).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Show all (28 more lines)" }),
    );
    await expect(canvas.getByText(/alert-40/)).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Show less" }),
    ).toBeVisible();
  },
};

/** A failed call says so on its line, in the error colour. */
export const Failed: Story = {
  args: {
    summary: "Check the new queue",
    output: "error: gate 4 has no route on yard-new",
    failed: true,
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", {
        name: "Bash · Check the new queue · Failed",
      }),
    ).toBeVisible();
  },
};

/** A call still running: no output yet. */
export const Running: Story = {
  args: { output: null, startOpen: true },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("No output yet."),
    ).toBeVisible();
  },
};
