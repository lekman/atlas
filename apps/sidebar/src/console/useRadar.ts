import type { Runtime } from "@atlas/runtime";
import {
  CalendarDays,
  type CalendarSpan,
  type RadarArea,
} from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";
import { useMemo, useState } from "react";

import type { SidebarConfig } from "../config";
import { RadarInputs } from "./radar-inputs";
import { useRadarFeeds } from "./useRadarFeeds";
import { useRadarSources } from "./useRadarSources";

/**
 * Radar's state: the day report, the meetings, the tickets and the
 * finance pack, with each task's state now from the worklist, and what
 * the reader has picked. The day and the pack are read only while Radar
 * is open. The calendar's span stays null until the reader picks one, so
 * the calendar opens on what its width fits, and the meetings are read for
 * the week it shows as well as the next seven days.
 */
export function useRadar(
  runtime: Runtime,
  config: SidebarConfig,
  items: WorkItem[],
  now: Date,
  open: boolean,
) {
  const [day, setDay] = useState<Date | null>(null);
  const shownDay = day ?? now;
  const sources = useRadarSources(
    runtime,
    config,
    items,
    now,
    CalendarDays.week(shownDay),
  );
  const feeds = useRadarFeeds(runtime, open);
  const [area, setArea] = useState<RadarArea>("day");
  const [span, setSpan] = useState<CalendarSpan | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const planned = feeds.day?.brief?.planned;
  const { dayClient } = feeds;
  const states = useMemo(
    () =>
      RadarInputs.states(
        items,
        (planned ?? []).map((t) => ({
          id: t.id,
          client: dayClient(t.clientId),
        })),
      ),
    // biome-ignore lint/correctness/useExhaustiveDependencies: dayClient follows the day's answer, which planned follows too.
    [items, planned],
  );
  const meetings = useMemo(
    () => (sources.events ? RadarInputs.meetings(sources.events) : []),
    [sources.events],
  );
  return {
    ...sources,
    ...feeds,
    /** Each task's state now, by task id, for the day's progress. */
    states,
    /** The week's meetings in Radar's shape; empty until a calendar answers. */
    meetings,
    /** The area shown; Finance falls back to Day when there is no pack. */
    area: area === "finance" && !feeds.finance ? "day" : area,
    setArea,
    span,
    setSpan,
    /** The day the calendar shows; today until the reader steps away. */
    calendarDay: shownDay,
    setCalendarDay: setDay,
    /** The meeting picked on the calendar, by id, or null. */
    picked,
    setPicked,
  };
}
