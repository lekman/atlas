import { sampleDataset } from "@atlas/fixtures";
import { worlds } from "@atlas/worlds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import {
  storyLighting,
  storyWorld,
  WorldFrame,
} from "../../stories/WorldFrame";
import { ShellFull } from "./ShellFull";

/** The selection with nothing picked yet. */
const view = {
  selected: null,
  detailsOpen: false,
  setDetailsOpen: fn(),
  camera: { x: 210, y: 160, scale: 0.4 },
  select: fn(),
  deselect: fn(),
};

const log = {
  entries: [],
  subject: null,
  showingAllEvents: false,
  setShowingAllEvents: fn(),
};

const meta = {
  title: "Components/Atlas Shell Parts/Full View",
  component: ShellFull,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    dataset: sampleDataset,
    world: worlds.astronomer,
    isPhone: false,
    viewport: { width: 1000, height: 640 },
    view,
    log,
    today: "2026-10-12",
    drawer: "shut",
    onDrawerChange: fn(),
    onAction: fn(),
    onOpenInObsidian: fn(),
  },
  render: (args, { globals }) => (
    <WorldFrame
      world={storyWorld(globals)}
      lighting={storyLighting(globals)}
      width={1040}
    >
      <div style={{ position: "relative", height: 640 }}>
        <ShellFull {...args} world={worlds[storyWorld(globals)]} />
      </div>
    </WorldFrame>
  ),
} satisfies Meta<typeof ShellFull>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The HUD and the log around the map, with nothing selected. */
export const NothingSelected: Story = { name: "Nothing Selected" };

/** A question selected: the HUD holds it with its buttons. */
export const AQuestionSelected: Story = {
  name: "A Question Selected",
  args: { view: { ...view, selected: "day-rate" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("article", { name: /raise the day rate/i }),
    ).toBeInTheDocument();
  },
};

/** On a phone: no HUD, and the selected record is a sheet along the bottom. */
export const OnAPhone: Story = {
  name: "On a Phone",
  args: { isPhone: true, view: { ...view, selected: "day-rate" } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".atlas-sheet")).not.toBeNull();
    await expect(canvasElement.querySelector(".atlas-hud")).toBeNull();
  },
};
