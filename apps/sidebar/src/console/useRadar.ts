import type { Runtime } from "@atlas/runtime";
import { radarTickets, type RadarView } from "@atlas/ui/console";
import { jiraErrorText, readJira, type WorkItem } from "@atlas/ui/sidebar";
import { useMemo, useState } from "react";

import type { SidebarConfig } from "../config";
import { useCalendar } from "../useCalendar";
import { useGitHub } from "../useGitHub";
import { useMonday } from "../useMonday";
import { useStored } from "../useStored";
import { worklistMeetings } from "../worklist";
import { StoredDocuments } from "./stored-documents";

/**
 * Radar's state: the trackers' tickets and the week's meetings, as the
 * sidebar reads them, with what failed in words, and the list's view.
 */
export function useRadar(
  runtime: Runtime,
  config: SidebarConfig,
  items: WorkItem[],
  now: Date,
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
  const calendar = useCalendar(runtime, config, eventsDoc, now, workMeetings);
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
  const [view, setView] = useState<RadarView>("meetings");
  const [showTracked, setShowTracked] = useState(false);
  return {
    tickets,
    /** The week's meetings, null until a calendar has answered. */
    events: calendar.events,
    notes: [
      ...(jiraDoc && !jiraDoc.ok ? [jiraErrorText(jiraDoc.error)] : []),
      ...(monday.error ? [monday.error.text] : []),
      ...(github.error ? [github.error.text] : []),
      ...calendar.errors.map((e) => e.text),
    ],
    view,
    setView,
    showTracked,
    setShowTracked,
  };
}
