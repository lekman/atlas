import type { WaitingItem } from "@atlas/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { SidebarOverlays } from "./SidebarOverlays";
import type { SidebarState } from "./useSidebar";
import { SidebarStory, storyTask } from "./stories/SidebarStory";

const ask: WaitingItem = {
  kind: "atlas",
  id: "q-lab-notes",
  ask: "Should the lab notes move to the shared drive?",
  worker: "lab-notes",
  customer: "halcyon",
};

/** The overlays with `open` laid over the sidebar's state. */
const opened = (open: (s: SidebarState) => Partial<SidebarState>) => ({
  render: (_args: unknown, { globals }: { globals: { lighting?: string } }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <SidebarOverlays s={{ ...s, ...open(s) }} />}
    </SidebarStory>
  ),
});

const meta = {
  title: "Sidebar/App/Sidebar Overlays",
  component: SidebarOverlays,
  tags: ["autodocs"],
  ...opened(() => ({ asking: ask })),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** An ask with no task, open to answer. */
export const Ask: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Should the lab notes move to the shared drive?"),
    ).toBeInTheDocument();
  },
};

/** The settings: world, lighting and sound. */
export const Settings: Story = {
  globals: { lighting: "night" },
  ...opened(() => ({ settingsOpen: true })),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("radio").length).toBeGreaterThan(0);
  },
};

/** Triage with the ungraded tasks it was opened with. */
export const Triage: Story = {
  ...opened(() => ({
    triage: [{ ...storyTask, quadrant: undefined }],
    workItems: [{ ...storyTask, quadrant: undefined }],
  })),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Move the depot alerts to the new queue"),
    ).toBeInTheDocument();
  },
};

/** A task's details over the worklist. */
export const Details: Story = {
  ...opened(() => ({ openItem: storyTask })),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Move the depot alerts to the new queue"),
    ).toBeInTheDocument();
  },
};
