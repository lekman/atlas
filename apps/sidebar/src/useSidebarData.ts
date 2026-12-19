// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import { readJira, type Sizing } from "@atlas/ui/sidebar";
import { useMemo } from "react";

import type { SidebarConfig } from "./config";
import { useCalendar } from "./useCalendar";
import { useCommander } from "./useCommander";
import { readDetailsIndex, useDetailsCopies } from "./useDetails";
import { useGitHub } from "./useGitHub";
import { useHosts } from "./useHosts";
import { useMonday } from "./useMonday";
import { usePlanning } from "./usePlanning";
import { usePullsRefresh } from "./usePullRequests";
import { useRelease } from "./useRelease";
import { useStored } from "./useStored";
import { useSync } from "./useSync";
import { useTaskActions } from "./useTaskActions";
import { useWaiting } from "./useWaiting";
import { useWorklist } from "./useWorklist";
import { worklistMeetings } from "./worklist";

/** The stored calendar events, as the Mac's sync left them. */
const readEvents = (d: unknown) =>
  typeof d === "object" && d !== null
    ? (d as { syncedAt?: string; items?: unknown })
    : null;

/** The stored value and effort suggestions, by task id. */
const readSizing = (d: unknown) => {
  const items = (d as { items?: unknown } | null)?.items;
  return typeof items === "object" && items !== null
    ? (items as Record<string, Sizing>)
    : null;
};

/**
 * Everything the sidebar reads and the actions that change it: hosts,
 * asks, release, trackers, the worklist and its details, Commander,
 * planning and the calendar. Each source keeps its own state and failure.
 */
export function useSidebarData(
  runtime: Runtime,
  config: SidebarConfig,
  now: Date,
) {
  const mondayTracker = config.trackers.find((t) => t.monday);
  const githubTracker = config.trackers.find((t) => t.github);
  const hosts = useHosts(runtime);
  const waiting = useWaiting(runtime);
  const release = useRelease(runtime);
  const monday = useMonday(runtime, mondayTracker?.monday);
  const github = useGitHub(runtime, githubTracker?.github);
  const jira = useStored(runtime, "board/jira", readJira);
  const events = useStored(runtime, "board/events", readEvents);
  const sync = useSync(runtime, {
    jira: jira?.syncedAt,
    events: events?.syncedAt,
  });
  const worklist = useWorklist(runtime, now);
  const workItems = worklist.doc?.items ?? null;
  const detailsIndex = useStored(runtime, "board/details", readDetailsIndex);
  useDetailsCopies(runtime, workItems, worklist.liveAt, detailsIndex);
  const commander = useCommander(runtime, config.inbox);
  const actions = useTaskActions(runtime, commander, worklist.apply);
  const planning = usePlanning(runtime, commander, workItems, worklist.apply);
  const sizing = useStored(runtime, "board/sizing", readSizing);
  usePullsRefresh(runtime, workItems, worklist.liveAt);
  const meetings = useMemo(
    () =>
      worklistMeetings(
        workItems ?? [],
        config.calendar?.timeZone ?? "Europe/London",
      ),
    [workItems, config],
  );
  const calendar = useCalendar(runtime, config, events, now, meetings);
  return {
    hosts,
    waiting,
    release,
    mondayTracker,
    monday,
    githubTracker,
    github,
    jiraTracker: config.trackers.find((t) => t.logo === "jira"),
    jira,
    sync,
    worklist,
    workItems,
    detailsIndex,
    commander,
    actions,
    planning,
    sizing,
    calendar,
    // The client whose release status the sidebar shows, if any.
    releaseClient: config.trackers.find((t) => t.release)?.client,
  };
}

/** What `useSidebarData` gives. */
export type SidebarData = ReturnType<typeof useSidebarData>;
