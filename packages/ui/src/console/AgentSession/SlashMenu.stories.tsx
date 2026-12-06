import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { sampleSlashCommands } from "@atlas/fixtures";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SlashMenu } from "./SlashMenu";

const meta = {
  title: "Components/Console/Agent Session/Slash Menu",
  tags: ["autodocs"],
  component: SlashMenu,
  args: { commands: sampleSlashCommands, onPick: fn(), onClose: fn() },
  render: (args) => (
    <ConsoleComponentFrame>
      <SlashMenu {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SlashMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The terminal's commands, each with what it does; the arrow keys move and Enter picks. */
export const Commands: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const filter = canvas.getByRole("combobox", { name: "Filter commands" });
    await expect(filter).toHaveFocus();
    await userEvent.type(filter, "wrap{ArrowDown}{Enter}");
    await expect(args.onPick).toHaveBeenCalledWith("/wrap:session");
  },
};

/** Nothing matches what was typed. */
export const NoMatch: Story = {
  name: "No Match",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("combobox"), "zzz");
    await expect(canvas.getByText("No command matches.")).toBeVisible();
    await expect(canvas.getByRole("combobox")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  },
};

/** The commands could not be read, and the menu says why; Escape closes it. */
export const NotRead: Story = {
  name: "Not Read",
  args: { commands: null, note: "server/t8 isn't running Claude Code." },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("server/t8 isn't running Claude Code."),
    ).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).toHaveBeenCalled();
  },
};
