import { sampleFileCalls } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ChatItems } from "../chat-items";
import { FileCalls } from "../file-calls";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { FileEdit } from "./FileEdit";

/** The sample calls as the chat reads them, from the session's folder. */
const items = ChatItems.from(sampleFileCalls, "/work/depot");

/** The edit with this tool use id, as FileEdit's props. */
const edit = (id: string) => {
  const item = items.find((i) => i.id === `call-${id}`);
  if (item?.kind !== "edit") throw new Error(`No edit ${id}`);
  return item;
};

/** Eighty route lines with every fourth one moved, a diff longer than the chat shows at first. */
const longChange = (() => {
  const before = Array.from(
    { length: 80 },
    (_, i) => `gate.${i + 1} = "depot-old"`,
  );
  const after = before.map((l, i) =>
    i % 4 === 0 ? l.replace("old", "new") : l,
  );
  const read = FileCalls.read(
    "Edit",
    JSON.stringify({
      file_path: "alerts/gates.toml",
      old_string: before.join("\n"),
      new_string: after.join("\n"),
    }),
  );
  return read?.kind === "edit" ? read.changes : [];
})();

/** An edit whose new text the host cut short, as `inputCut` names it: the diff has the twelve lines it sent. */
const cutChange = (() => {
  const before = Array.from(
    { length: 10 },
    (_, i) => `gate.${i + 1} = "depot-old"`,
  );
  const after = Array.from(
    { length: 12 },
    (_, i) => `gate.${i + 1} = "depot-new"`,
  );
  const read = FileCalls.read(
    "Edit",
    JSON.stringify({
      file_path: "alerts/gates.toml",
      old_string: `${before.join("\n")}\n`,
      new_string: `${after.join("\n")}\n`,
    }),
    ["/new_string"],
  );
  return read?.kind === "edit" ? read.changes : [];
})();

const meta = {
  title: "Components/Console/Agent Chat/File Edit",
  tags: ["autodocs"],
  component: FileEdit,
  args: edit("edit"),
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <FileEdit {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof FileEdit>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An Edit, open: the file from the terminal's folder, the counts, and the diff with its unchanged lines; a press folds it. */
export const Edit: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const line = canvas.getByRole("button", {
      name: "Edit · alerts/depot.toml · 3 added, 3 removed",
    });
    await expect(line).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getAllByText('queue = "depot-new"')).toHaveLength(3);
    await userEvent.click(line);
    await expect(line).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByText('queue = "depot-new"')).toBeNull();
  },
};

/** A MultiEdit: each change named, and the one that replaces every match says so. */
export const MultiEdit: Story = {
  args: edit("multi"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Change 1 of 2")).toBeVisible();
    await expect(canvas.getByText("Change 2 of 2 · Every match")).toBeVisible();
  },
};

/** A failed edit: Failed on its line, the diff it tried, and the error under it. */
export const Failed: Story = {
  args: edit("missed"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: /· Failed$/ }),
    ).toBeVisible();
    await expect(canvas.getByText("Error")).toBeVisible();
    await expect(canvas.getByText(/String to replace not found/)).toBeVisible();
  },
};

/** Still running: Running on its line, the diff already shown. */
export const Running: Story = {
  args: { ...edit("edit"), output: null, running: true },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: /· Running$/ }),
    ).toBeVisible();
  },
};

/** An edit the host cut short: its line, its label and a note under the diff say so. */
export const CutShort: Story = {
  name: "Cut Short",
  args: { ...edit("edit"), path: "alerts/gates.toml", changes: cutChange },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Edit · alerts/gates.toml · 12 added, 10 removed, cut short",
      }),
    ).toBeVisible();
    await expect(canvas.getByText("Cut short")).toBeVisible();
    await expect(
      canvas.getByText(/This change is too long to send whole/),
    ).toBeVisible();
  },
};

/** A long diff shows its first rows and Show all, which shows the rest and then Show less. */
export const LongDiff: Story = {
  name: "Long Diff",
  args: { ...edit("edit"), path: "alerts/gates.toml", changes: longChange },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText('gate.77 = "depot-new"')).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: /^Show all/ }));
    await expect(canvas.getByText('gate.77 = "depot-new"')).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Show less" }));
    await expect(canvas.queryByText('gate.77 = "depot-new"')).toBeNull();
  },
};
