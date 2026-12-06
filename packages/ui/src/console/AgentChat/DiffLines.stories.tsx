import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { LineDiff } from "../line-diff";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { DiffLines } from "./DiffLines";

/** Twelve route lines, with the queue changed on the seventh. */
const before = Array.from(
  { length: 12 },
  (_, i) => `gate.${i + 1} = "depot-old"`,
);
const after = before.map((line, i) =>
  i === 6 ? line.replace("depot-old", "depot-new") : line,
);

const meta = {
  title: "Components/Console/Agent Chat/Diff Lines",
  tags: ["autodocs"],
  component: DiffLines,
  args: {
    rows: LineDiff.rows(LineDiff.lines(before.join("\n"), after.join("\n"))),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <DiffLines {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof DiffLines>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One changed line with three unchanged lines each side; the runs left out read as one line that counts them. */
export const OneChange: Story = {
  name: "One Change",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("⋯ 3 unchanged lines")).toBeVisible();
    await expect(canvas.getByText("⋯ 2 unchanged lines")).toBeVisible();
    const marks = [
      ...canvasElement.querySelectorAll(".console-chat-diff-mark"),
    ].map((m) => m.textContent);
    await expect(marks.filter((m) => m === "-")).toHaveLength(1);
    await expect(marks.filter((m) => m === "+")).toHaveLength(1);
  },
};

/** A new text, every line added: the + marks say so, as well as the mint tint. */
export const AllAdded: Story = {
  name: "All Added",
  args: {
    rows: LineDiff.rows(
      LineDiff.lines("", '[fallback]\nqueue = "yard-new"\nretries = 1'),
    ),
  },
};

/** A line wider than the box: the diff scrolls sideways, and the tint runs the whole width. */
export const WideLine: Story = {
  name: "Wide Line",
  args: {
    rows: LineDiff.rows(
      LineDiff.lines(
        `note = "${"the depot alerts go to the old queue until the cut-over ".repeat(3)}"`,
        `note = "${"the depot alerts go to the new queue from today onwards ".repeat(3)}"`,
      ),
    ),
  },
};
