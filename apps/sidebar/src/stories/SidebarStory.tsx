/**
 * The sidebar's state for the app's stories: `useSidebar` on the stories'
 * invented runtime and clients, at the stories' fixed time. Every task,
 * ask and tracker item here is made up; see .claude/rules/client-content.md.
 */
import type { MondayPage, WorkItem } from "@atlas/ui/sidebar";
import { mondayPage, SidebarFrame } from "@atlas/ui/sidebar";
import { useState, type ReactNode } from "react";

import type { SidebarConfig } from "../config";
import {
  STORY_NOW,
  storyConfig,
  storyRuntime,
} from "../console/stories/story-runtime";
import { type SidebarState, useSidebar } from "../useSidebar";

/** The stories' clients, with a Monday board for Kestrel Freight and Jira for Halcyon Labs. */
export const trackerConfig: SidebarConfig = {
  ...storyConfig,
  trackers: [
    {
      client: "kestrel",
      source: "Monday",
      logo: "monday",
      monday: {
        boardId: 1,
        personColumn: "person",
        personId: "1",
        columns: { status: "status", priority: "priority", key: "number" },
        keyPrefix: "KF",
      },
    },
    { client: "halcyon", source: "Jira", logo: "jira" },
    {
      client: "meridian",
      source: "GitHub",
      logo: "github",
      github: { owner: "meridian-bank", name: "ledger" },
    },
  ],
};

const hoursAgo = (h: number) =>
  new Date(STORY_NOW.getTime() - h * 3600000).toISOString();

/** Two Monday items: KF-12 has a task in the worklist, KF-301 does not. */
export const mondayExample: MondayPage = mondayPage(
  {
    items: [
      [12, "Depot alerts move to the new queue", "Working on it", "High"],
      [301, "Scanner API rejects pallets over 1,000 kg", "Stuck", "Critical"],
    ].map(([n, name, status, priority]) => ({
      name,
      url: `https://example.monday.com/boards/1/pulses/${n}`,
      updated_at: hoursAgo(2),
      group: { title: "Sprint 12" },
      column_values: { status, priority, number: String(n) },
    })),
  },
  { status: "status", priority: "priority", key: "number" },
  "KF",
);

/** A task in the worklist, as the stories' runtime gives it. */
export const storyTask: WorkItem = {
  ref: "db:1",
  title: "Move the depot alerts to the new queue",
  customer: "kestrel",
  band: "today",
  day: "2026-10-19",
  key: "KF-12",
  quadrant: "Q1-do-now",
};

/**
 * Renders `children` with the sidebar's state, inside the sidebar's frame
 * in the chosen world's look, as the app shows it.
 * Kept worklist and view choices are cleared first, so each story starts
 * from the same place.
 */
export function SidebarStory({
  children,
  config = storyConfig,
  night = false,
}: {
  children: (s: SidebarState) => ReactNode;
  config?: SidebarConfig;
  night?: boolean;
}) {
  const [runtime] = useState(() => {
    for (const key of Object.keys(localStorage))
      if (key.startsWith("db.")) localStorage.removeItem(key);
    return storyRuntime();
  });
  const s = useSidebar(runtime, config, STORY_NOW, null);
  return (
    <div style={{ maxWidth: 420 }}>
      <SidebarFrame theme={night ? "dark" : "light"}>
        {children(s)}
      </SidebarFrame>
    </div>
  );
}
