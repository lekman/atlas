import type { Runtime } from "@atlas/runtime";
import { mergeEvents, type WorkItem } from "@atlas/ui/sidebar";
import { useMemo } from "react";

import type { SidebarConfig } from "../config";
import { useCalendar } from "../useCalendar";
import { useStored } from "../useStored";
import { worklistMeetings } from "../worklist";
import { StoredDocuments } from "./stored-documents";

/**
 * Radar's meetings: the next seven days, as the agenda needs, and the week
 * the calendar shows, each in its own bounded read, so stepping weeks ahead
 * never leaves a week past a read's limit. The two merge, a meeting in both
 * once; they are null until either has answered. A failure shows once.
 */
export function useRadarMeetings(
  runtime: Runtime,
  config: SidebarConfig,
  items: WorkItem[],
  now: Date,
  /** The week the calendar shows, Monday to Monday. */
  week: { from: Date; to: Date },
) {
  const eventsDoc = useStored(runtime, "board/events", StoredDocuments.events);
  const workMeetings = useMemo(
    () => worklistMeetings(items, config.calendar?.timeZone ?? "Europe/London"),
    [items, config],
  );
  const next = useCalendar(runtime, config, eventsDoc, now, workMeetings);
  const shown = useCalendar(
    runtime,
    config,
    eventsDoc,
    now,
    workMeetings,
    week,
  );
  const events = useMemo(
    () =>
      next.events || shown.events
        ? mergeEvents([next.events ?? [], shown.events ?? []], now)
        : null,
    // biome-ignore lint/correctness/useExhaustiveDependencies: the merge follows the reads, not each tick.
    [next.events, shown.events],
  );
  return {
    /** The meetings of both reads, merged; null until a calendar has answered. */
    events,
    /** What failed, in words, once each. */
    errors: [...new Set([...next.errors, ...shown.errors].map((e) => e.text))],
  };
}
