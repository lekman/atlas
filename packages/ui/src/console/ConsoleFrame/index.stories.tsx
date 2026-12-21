import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import { storyFleets } from "../stories/ConsoleStoryFrame";
import { ConsoleFrame } from ".";

const meta = {
  title: "Components/Console Frame",
  tags: ["autodocs"],
  component: ConsoleFrame,
  args: {
    initialWidth: 1100,
    fleets: storyFleets,
    fleetId: "work",
    onFleetChange: fn(),
    score: 21,
    relay: { kind: "live" },
    section: "map",
    list: <p>The star map of Halcyon Labs</p>,
    wide: true,
    detail: null,
    onSelectSection: fn(),
    onBack: fn(),
    onSettings: fn(),
  },
  render: (args) => (
    <div style={{ width: 1100, height: 640, transform: "translateZ(0)" }}>
      <ConsoleFrame {...args} />
    </div>
  ),
} satisfies Meta<typeof ConsoleFrame>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The Map across the whole frame: the wide pane carries the section's name. */
export const WideMap: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("region", { name: "Map" }),
    ).toBeVisible();
  },
};

/** Missions on a laptop: the list and the detail side by side. */
export const ListAndDetail: Story = {
  args: { section: "missions", wide: false, list: <p>Three tasks</p> },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("region", { name: "Detail" }),
    ).toBeVisible();
  },
};
