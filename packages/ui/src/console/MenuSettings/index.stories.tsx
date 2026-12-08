import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import "../console.css";
import "../fonts";
import { MenuSettings } from ".";
import { railSections } from "../sections";

const meta = {
  title: "Components/Console/Menu Settings",
  tags: ["autodocs"],
  component: MenuSettings,
  args: {
    side: "bottom",
    onSide: fn(),
    focusRing: "keyboard",
    onFocusRing: fn(),
    order: railSections,
    onOrder: fn(),
  },
  render: (args) => (
    <div className="atlas-console" style={{ width: 380, padding: 16 }}>
      <MenuSettings {...args} />
    </div>
  ),
} satisfies Meta<typeof MenuSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every menu setting: the edge, the focus outline and the section order. */
export const Default: Story = {};

/** Moving a section in the order list reports the new order. */
export const ReorderTheMenu: Story = {
  name: "Reorder the Menu",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Move Beam up" }));
    await expect(args.onOrder).toHaveBeenCalledWith([
      "map",
      "beam",
      "missions",
      "radar",
      "agents",
      "shields",
      "log",
    ]);
  },
};

/** Without an order, as on a page that keeps no order, the list is not shown. */
export const NoOrder: Story = {
  args: { order: undefined, onOrder: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("list", { name: "Menu order" }),
    ).not.toBeInTheDocument();
  },
};
