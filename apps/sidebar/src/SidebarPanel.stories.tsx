import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { SidebarPanel } from "./SidebarPanel";
import { SidebarStory } from "./stories/SidebarStory";

/** The panel for the view `id`, as the sidebar shows it with every client. */
const panel = (id: string) => ({
  render: (_args: unknown, { globals }: { globals: { lighting?: string } }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => {
        const view = s.shown.views.find((v) => v.id === id);
        return view ? <SidebarPanel s={s} view={view} /> : null;
      }}
    </SidebarStory>
  ),
});

const meta = {
  title: "Sidebar/App/Sidebar Panel",
  component: SidebarPanel,
  tags: ["autodocs"],
  ...panel("worklist"),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** The worklist: today's tasks by client. */
export const Worklist: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("Move the depot alerts to the new queue"),
    ).toBeInTheDocument();
  },
};

/** The calendar: the worklist's meeting on today's day. */
export const Calendar: Story = {
  ...panel("agenda"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/Halcyon weekly sync/),
    ).toBeInTheDocument();
    await expect(canvas.getByText("All customers")).toBeInTheDocument();
  },
};

/** Host alerts for every client. */
export const HostAlerts: Story = {
  name: "Host Alerts",
  ...panel("hosts"),
};
