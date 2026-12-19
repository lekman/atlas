// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { sampleCommandError, sampleLocalCommand } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { LocalCommands } from "../local-commands";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { CommandOutput } from "./CommandOutput";

/** The output of a sample step, as the chat reads it. */
const outputOf = (text: string) => {
  const step = LocalCommands.of(text)?.find((s) => s.kind === "output");
  return step?.kind === "output"
    ? step
    : { text: "", stream: "stdout" as const, markdown: false };
};

const meta = {
  title: "Components/Console/Agent Chat/Command Output",
  tags: ["autodocs"],
  component: CommandOutput,
  args: outputOf(sampleLocalCommand[2]!.text),
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <CommandOutput {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof CommandOutput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** /context's output in Markdown: a heading and a table, folded after its first lines; Show all shows the second table. */
export const MarkdownTable: Story = {
  name: "Markdown Table",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: "Context usage" }),
    ).toBeVisible();
    await expect(canvas.getAllByRole("table")).toHaveLength(1);
    await expect(
      canvas.queryByText("Memory files", { selector: "h3" }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: /^Show all/ }));
    await expect(canvas.getAllByRole("table")).toHaveLength(2);
  },
};

/** An error from stderr, plain text under Error. */
export const StandardError: Story = {
  name: "Error",
  args: outputOf(sampleCommandError[1]!.text),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Error")).toBeVisible();
    await expect(
      canvas.getByText(/^Model 'depot-fast' not found/),
    ).toBeVisible();
  },
};

/** A short plain output, in the monospace face with no Show all. */
export const Plain: Story = {
  args: {
    text: "Set the model to sample-model",
    stream: "stdout",
    markdown: false,
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};
