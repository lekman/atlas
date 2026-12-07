import type { Runtime } from "@atlas/runtime";
import { radarTickets } from "@atlas/ui/console";
import { jiraErrorText, readJira, type WorkItem } from "@atlas/ui/sidebar";
import { useMemo } from "react";

import type { SidebarConfig } from "../config";
import { useCalendar } from "../useCalendar";
import { useGitHub } from "../useGitHub";
import { useMonday } from "../useMonday";
import { useStored } from "../useStored";
import { worklistMeetings } from "../worklist";
import { StoredDocuments } from "./stored-documents";

/**
 * What Radar shows from the sidebar's sources: the trackers' tickets and
 * the week's meetings, as the sidebar reads them, with what failed in words.
 */
export function useRadarSources(
  runtime: Runtime,
  config: SidebarConfig,
  items: WorkItem[],
  now: Date,
  /** The days to read meetings for; the next seven when left out. */
  range?: { from: Date; to: Date },
) {
  const mondayTracker = config.trackers.find((t) => t.monday);
  const githubTracker = config.trackers.find((t) => t.github);
  const jiraTracker = config.trackers.find((t) => t.logo === "jira");
  const monday = useMonday(runtime, mondayTracker?.monday);
  const github = useGitHub(runtime, githubTracker?.github);
  const jiraDoc = useStored(runtime, "board/jira", readJira);
  const eventsDoc = useStored(runtime, "board/events", StoredDocuments.events);
  const workMeetings = useMemo(
    () => worklistMeetings(items, config.calendar?.timeZone ?? "Europe/London"),
    [items, config],
  );
  const calendar = useCalendar(
    runtime,
    config,
    eventsDoc,
    now,
    workMeetings,
    range,
  );
  const tickets = useMemo(
    () =>
      jiraDoc === undefined && !monday.data && !github.data
        ? null
        : radarTickets({
            jira: jiraTracker
              ? { client: jiraTracker.client, doc: jiraDoc }
              : null,
            monday: mondayTracker
              ? { client: mondayTracker.client, page: monday.data }
              : null,
            github: githubTracker
              ? {
                  client: githubTracker.client,
                  page: github.data,
                  me: github.me,
                }
              : null,
            items,
          }),
    [jiraDoc, monday.data, github.data, github.me, items, config],
  );
  return {
    tickets,
    /** The week's meetings, null until a calendar has answered. */
    events: calendar.events,
    notes: [
      // The Mac's sync writes a Jira copy even where no tracker reads it; its failure matters only to a Jira reader.
      ...(jiraTracker && jiraDoc && !jiraDoc.ok
        ? [jiraErrorText(jiraDoc.error)]
        : []),
      ...(monday.error ? [monday.error.text] : []),
      ...(github.error ? [github.error.text] : []),
      ...calendar.errors.map((e) => e.text),
    ],
  };
}
