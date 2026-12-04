import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { FleetOptions } from "./FleetOptions.view";

const meta = {
  title: "Star Map/Fleet Options",
  component: FleetOptions,
  tags: ["autodocs"],
  args: {
    options: { groupByStatus: false, hideIdle: true, showStats: true },
    idleWord: "docked",
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <StoryTheme height={160}>
        <div style={{ padding: 12, display: "flex", justifyContent: "end" }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof FleetOptions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The "…" button opens three switches; each reports the new choice and the menu stays open. */
export const Choices: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Fleet options" }),
    );
    const group = canvas.getByRole("menuitemcheckbox", {
      name: "Group by status",
    });
    await expect(group).toHaveAttribute("aria-checked", "false");
    await expect(
      canvas.getByRole("menuitemcheckbox", {
        name: "Hide docked (idle) ships",
      }),
    ).toHaveAttribute("aria-checked", "true");
    await userEvent.click(group);
    await expect(args.onChange).toHaveBeenCalledWith({ groupByStatus: true });
    await userEvent.click(
      canvas.getByRole("menuitemcheckbox", { name: "Show stats" }),
    );
    await expect(args.onChange).toHaveBeenCalledWith({ showStats: false });
    await expect(
      canvas.getByRole("menu", { name: "Fleet options" }),
    ).toBeVisible();
  },
};

/** By keyboard: the first entry takes focus, the arrows move, Space picks, Escape closes and returns focus. */
export const Keyboard: Story = {
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole("button", { name: "Fleet options" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("menuitemcheckbox", { name: "Group by status" }),
      ).toHaveFocus(),
    );
    await userEvent.keyboard("{ArrowDown}");
    await expect(
      canvas.getByRole("menuitemcheckbox", {
        name: "Hide docked (idle) ships",
      }),
    ).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenCalledWith({ hideIdle: false });
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("menu")).toBeNull();
    await expect(button).toHaveFocus();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  },
};

/** Tab from an open menu closes it and moves on to the next control, not back to the "…" button. */
export const TabMovesOn: Story = {
  render: (args) => (
    <>
      <FleetOptions {...args} />
      <button type="button">Next control</button>
    </>
  ),
  play: async ({ canvas }) => {
    canvas.getByRole("button", { name: "Fleet options" }).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("menuitemcheckbox", { name: "Group by status" }),
      ).toHaveFocus(),
    );
    await userEvent.tab();
    await expect(canvas.queryByRole("menu")).toBeNull();
    await expect(
      canvas.getByRole("button", { name: "Next control" }),
    ).toHaveFocus();
  },
};
