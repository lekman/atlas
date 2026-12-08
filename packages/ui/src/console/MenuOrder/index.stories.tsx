import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import "../console.css";
import "../fonts";
import { MenuOrder } from ".";
import { railSections, type Section } from "../sections";

const meta = {
  title: "Components/Console/Menu Order",
  tags: ["autodocs"],
  component: MenuOrder,
  args: { order: railSections, onChange: fn() },
  render: (args) => (
    <div className="atlas-console" style={{ width: 360, padding: 16 }}>
      <MenuOrder {...args} />
    </div>
  ),
} satisfies Meta<typeof MenuOrder>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The menu's own order: nothing to reset, and the first and last moves do nothing. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Move Map up" }));
    await userEvent.click(canvas.getByRole("button", { name: "Reset order" }));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

/** Moving Radar up reports the order with Radar one place higher. */
export const MoveASection: Story = {
  name: "Move a Section",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Move Radar up" }),
    );
    await expect(args.onChange).toHaveBeenCalledWith([
      "map",
      "missions",
      "radar",
      "beam",
      "agents",
      "shields",
      "log",
    ]);
  },
};

/** A changed order, so Reset puts back the menu's own. */
export const Reordered: Story = {
  args: {
    order: ["radar", "beam", "missions", "map", "agents", "shields", "log"],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Reset order" }));
    await expect(args.onChange).toHaveBeenCalledWith([...railSections]);
  },
};

/** Moving with the keyboard keeps focus on the button, so a section can be moved several places in a row. */
export const KeyboardMoves: Story = {
  name: "Keyboard Moves",
  render: function Render(args) {
    const [order, setOrder] = useState<Section[]>([...railSections]);
    return (
      <div className="atlas-console" style={{ width: 360, padding: 16 }}>
        <MenuOrder
          order={order}
          onChange={(next) => {
            setOrder(next);
            args.onChange(next);
          }}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: "Move Log up" }).focus();
    await userEvent.keyboard("{Enter}{Enter}");
    const names = within(
      canvas.getByRole("list", { name: "Menu order" }),
    ).getAllByRole("listitem");
    await expect(names[4]).toHaveTextContent("Log");
    await expect(
      canvas.getByRole("button", { name: "Move Log up" }),
    ).toHaveFocus();
  },
};

/** Switching a section off reports it hidden; its row stays, so it can be shown again. */
export const HideASection: Story = {
  name: "Hide a Section",
  args: { hidden: [], onHidden: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("switch", { name: "Show Shields" }));
    await expect(args.onHidden).toHaveBeenCalledWith(["shields"]);
    await expect(canvas.queryByText(/shows no count/)).not.toBeInTheDocument();
  },
};

/** With one section left shown, its switch cannot be turned off, so the menu is never empty. */
export const LastSectionShown: Story = {
  name: "Last Section Shown",
  args: {
    hidden: railSections.filter((section) => section !== "missions"),
    onHidden: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("switch", { name: "Show Missions" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("switch", { name: "Show Map" }),
    ).not.toBeChecked();
    await expect(canvas.getByText(/shows no count/)).toBeVisible();
  },
};
