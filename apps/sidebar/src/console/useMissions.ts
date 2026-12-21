import type { Runtime } from "@atlas/runtime";
import {
  type MissionsFilter,
  type MissionsListProps,
  type MissionsPane,
  type MissionsView,
  type Range,
  taskKey,
} from "@atlas/ui/console";
import { jiraStatuses, type WorkItem } from "@atlas/ui/sidebar";
import { useState } from "react";

import type { Commander } from "../useCommander";
import { readDetailsIndex, useDetails } from "../useDetails";
import { usePullRequests } from "../usePullRequests";
import { useStored } from "../useStored";
import { ConsoleStorage } from "./console-storage";
import { useKeptText } from "./useKeptText";

/** A saved filter on Missions: today's order, waiting on me, or all open. */
type SavedFilter = NonNullable<MissionsListProps["saved"]>;

/** The filter Missions opens with: open tasks only, none done or waiting on a merge. */
const OPEN_ONLY: MissionsFilter = { done: false, waiting: false };

/**
 * Missions' state: the saved filter, the pane, the range and view shown, the search, the filter and
 * the folded groups, and the task open with its details page, its pull
 * requests, Jira's statuses and Commander's latest word on it. The task
 * open is kept on this device, so a reload opens it again; a kept task
 * that is no longer on the board opens nothing. Its details page and pull
 * requests are read only while Missions is open.
 */
export function useMissions(
  runtime: Runtime,
  items: readonly WorkItem[],
  commander: Commander,
  inMissions = true,
) {
  const jira = useStored(runtime, "board/jira", jiraStatuses);
  const detailsIndex = useStored(runtime, "board/details", readDetailsIndex);
  const [saved, setSaved] = useState<SavedFilter>("open");
  const [range, setRange] = useState<Range>("today");
  const [pane, setPane] = useState<MissionsPane>("tasks");
  const [view, setView] = useState<MissionsView>("list");
  const [selected, setSelected] = useKeptText(ConsoleStorage.TASK);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MissionsFilter>(OPEN_ONLY);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const task = items.find((t) => taskKey(t) === selected) ?? null;
  const reading = inMissions ? task : null;
  const details = useDetails(runtime, reading, detailsIndex?.items ?? {});
  const pulls = usePullRequests(runtime, reading);
  const latest = task ? commander.latest(task.ref) : null;
  return {
    /** The saved filter: today's order, waiting on me, or all open. */
    saved,
    setSaved,
    /** The pane shown: the task list, or the meetings, tickets or finance. */
    pane,
    setPane,
    range,
    setRange,
    view,
    setView,
    /** The open task's key, from `taskKey`. */
    selected,
    setSelected,
    query,
    setQuery,
    filter,
    setFilter,
    folded,
    setFolded,
    /** The open task, or null. */
    task,
    details,
    pulls,
    jira,
    /** Commander's latest request about the open task, in a line. */
    requestLine: latest
      ? [latest.summary ?? `${latest.action} ${latest.state}`, latest.worker]
          .filter(Boolean)
          .join(" · ")
      : null,
  };
}
