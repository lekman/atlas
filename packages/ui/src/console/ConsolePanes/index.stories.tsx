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

/** Radar's wide pane is named Radar, so a screen reader's landmarks say where the reader is. */
export const WideRadar: Story = {
  args: { section: "radar", wide: true, list: <p>Today's order</p> },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("region", { name: "Radar" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Map" })).toBeNull();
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
