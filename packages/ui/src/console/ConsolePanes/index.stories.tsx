import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { ConsolePanes } from ".";

const meta = {
  title: "Components/Console Panes",
  tags: ["autodocs"],
  component: ConsolePanes,
  args: {
    section: "missions",
    layout: "split",
    settings: null,
    wide: false,
    list: <p>Three tasks for Halcyon Labs</p>,
    detail: null,
    onBack: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <main className="console-panes">
        <ConsolePanes {...args} />
      </main>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ConsolePanes>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two panes: the list, and beside it the line that asks the reader to pick an item. */
export const ListAndDetail: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("region", { name: "List" })).toBeVisible();
    await expect(
      canvas.getByText("Select an item to see it here."),
    ).toBeVisible();
  },
};

/** The Map's wide pane is named Map, so a screen reader's landmarks say where the reader is. */
export const WideMap: Story = {
  args: { section: "map", wide: true, list: <p>The star map</p> },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("region", { name: "Map" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "List" })).toBeNull();
  },
};

/** One pane with an item open: the item replaces the list, and Back reports. */
export const OnePaneWithAnItem: Story = {
  args: { layout: "single", detail: <p>Draft the lab rota</p> },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Back" }));
    await expect(args.onBack).toHaveBeenCalled();
  },
};
