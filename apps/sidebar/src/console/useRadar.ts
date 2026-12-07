import type { Runtime } from "@atlas/runtime";
import type { CalendarSpan, RadarArea } from "@atlas/ui/console";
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
 * the calendar opens on what its width fits.
 */
export function useRadar(
  runtime: Runtime,
  config: SidebarConfig,
  items: WorkItem[],
  now: Date,
  open: boolean,
) {
  const sources = useRadarSources(runtime, config, items, now);
  const feeds = useRadarFeeds(runtime, open);
  const [area, setArea] = useState<RadarArea>("day");
  const [span, setSpan] = useState<CalendarSpan | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const states = useMemo(() => RadarInputs.states(items), [items]);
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
    /** The meeting picked on the calendar, or null. */
    picked: meetings.find((m) => m.id === picked) ?? null,
    setPicked,
  };
}
