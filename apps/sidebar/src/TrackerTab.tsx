import {
  GitHubList,
  JiraList,
  Panel,
  type SidebarView,
} from "@atlas/ui/sidebar";
import type { ReactNode } from "react";

import { dayKey } from "./day";
import { MondayTab } from "./MondayTab";
import type { SidebarState } from "./useSidebar";

/** The folded groups kept under `prefix`, without it. */
const unprefixed = (set: ReadonlySet<string>, prefix: string) =>
  new Set(
    [...set]
      .filter((k) => k.startsWith(prefix))
      .map((k) => k.slice(prefix.length)),
  );

/**
 * A client's tracker tab: its Monday, Jira or GitHub list, or a loading
 * panel for a tracker the sidebar does not read yet. With every client
 * shown, release status sits above its client's tracker.
 */
export function TrackerTab({
  s,
  view,
  release,
}: {
  s: SidebarState;
  view: SidebarView & { label: string };
  /** The release status, for the client the configuration gives it to. */
  release: ReactNode;
}) {
  const { now, clientOf, jiraTracker, githubTracker } = s;
  return (
    <>
      {view.id === s.releaseClient && s.focus === "all" && release}
      {view.id === s.mondayTracker?.client ? (
        <MondayTab s={s} tracker={s.mondayTracker} />
      ) : view.id === jiraTracker?.client ? (
        <JiraList
          title={`${clientOf(view.id).name} · ${jiraTracker.title ?? "Jira, assigned to me"}`}
          doc={s.jira}
          folded={unprefixed(s.jiraFolded, "cat:")}
          onFold={s.foldJira}
          today={dayKey(now)}
          now={now}
        />
      ) : view.id === githubTracker?.client && githubTracker.github ? (
        <GitHubList
          title={`${clientOf(view.id).name} · ${githubTracker.title ?? "GitHub issues"}`}
          repo={`${githubTracker.github.owner}/${githubTracker.github.name}`}
          page={s.github.data}
          error={s.github.error}
          me={s.github.me}
          mine={s.githubMine}
          onMine={s.chooseMine}
          folded={unprefixed(s.githubFolded, "lb:")}
          onFold={s.foldGithub}
          colour={clientOf(view.id).colour}
          updatedAt={s.github.updatedAt}
          now={now}
        />
      ) : (
        <Panel title={view.label} loading />
      )}
    </>
  );
}
