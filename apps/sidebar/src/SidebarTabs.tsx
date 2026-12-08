import {
  hostsTab,
  openCount,
  releaseCount,
  Tabs,
  upcomingCount,
} from "@atlas/ui/sidebar";

import { dayKey } from "./day";
import type { SidebarState } from "./useSidebar";
import { tabLook } from "./views";

/**
 * The sidebar's view tabs, as icons, each with its count. Tracker tabs
 * count as the previous page did: Monday items not done, Jira issues when
 * the sync worked, GitHub's open total.
 */
export function SidebarTabs({ s }: { s: SidebarState }) {
  const { monday, jira, github, workItems, now, shownEvents } = s;
  return (
    <Tabs
      label="Views"
      idPrefix="sidebar"
      tabs={s.shown.views.map((v) => ({
        id: v.id,
        label: v.label,
        iconOnly: true,
        ...tabLook(s.config, v.id),
        ...(v.id === "hosts" ? hostsTab(s.shownHosts) : {}),
        ...(v.id === s.mondayTracker?.client && monday.data
          ? { count: String(monday.data.items.length) }
          : {}),
        ...(v.id === s.jiraTracker?.client && jira?.ok
          ? { count: String(jira.items.length) }
          : {}),
        ...(v.id === s.githubTracker?.client && github.data
          ? { count: String(github.data.total) }
          : {}),
        ...(v.id === "worklist" && workItems
          ? {
              count: String(
                openCount(
                  workItems,
                  s.band,
                  dayKey(now),
                  dayKey(s.tomorrow),
                  s.inFocus,
                ),
              ),
            }
          : {}),
        ...(v.id === "release" ? { count: releaseCount(s.release.data) } : {}),
        ...(v.id === "agenda" && shownEvents
          ? { count: String(upcomingCount(shownEvents, now)) }
          : {}),
      }))}
      selected={s.shown.selected}
      onSelect={s.open}
    />
  );
}
