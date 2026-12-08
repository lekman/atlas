import { TabPanel } from "@atlas/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { SidebarStory, trackerConfig } from "./stories/SidebarStory";
import { SidebarTabs } from "./SidebarTabs";
import type { SidebarState } from "./useSidebar";

/** The tabs with an empty panel for each, as the tabs control them. */
function TabsWithPanels({ s }: { s: SidebarState }) {
  return (
    <>
      <SidebarTabs s={s} />
      {s.shown.views.map((v) => (
        <TabPanel
          key={v.id}
          idPrefix="sidebar"
          id={v.id}
          selected={s.shown.selected}
        >
          {null}
        </TabPanel>
      ))}
    </>
  );
}

const meta = {
  title: "Sidebar/App/Sidebar Tabs",
  component: SidebarTabs,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <TabsWithPanels s={s} />}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** The worklist, calendar and host alerts, the worklist chosen. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tabs = canvas.getAllByRole("tab");
    await expect(tabs).toHaveLength(3);
    await expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  },
};

/** A tab for each client's tracker between the calendar and host alerts. */
export const WithTrackers: Story = {
  name: "With Trackers",
  render: (_args, { globals }) => (
    <SidebarStory config={trackerConfig} night={globals.lighting === "night"}>
      {(s) => <TabsWithPanels s={s} />}
    </SidebarStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("tab")).toHaveLength(6);
  },
};
