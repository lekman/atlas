// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import {
  googleEvents,
  mergeEvents,
  outlookEvents,
  type CalendarEvent,
} from "@atlas/ui/sidebar";
import { useMemo } from "react";

import { CalendarReads } from "./calendar-reads";
import { classify, type SidebarConfig } from "./config";
import { useFeed } from "./useFeed";

/** The calendar as Radar and the agenda read it: the events, what failed, and whether some are placeholders. */
export interface Calendar {
  /** Every event of the week, merged; null until a calendar set up has answered, at once with none set up. */
  events: CalendarEvent[] | null;
  /** What failed, in words, with the calendar it belongs to. */
  errors: Array<{ text: string; tone: "warn" | "err" }>;
  /** True when the placeholder client's meetings are placeholders. */
  usingSamples: boolean;
}

/**
 * The week's calendar: Google and Outlook through their connectors every
 * five minutes, the client feeds the Mac's sync stores, and placeholders
 * for a client without a calendar. The connectors are asked for the next
 * seven days, or for `range` when given, as Radar does for the week it
 * shows. The watches restart each day, and when the range moves.
 */
export function useCalendar(
  runtime: Runtime,
  config: SidebarConfig,
  feeds: unknown,
  now: Date,
  /** Meetings from other sources, as the worklist's. */
  more: readonly CalendarEvent[] = [],
  /** The days to ask the connectors for, from midnight to midnight; the next seven days when left out. */
  range?: { from: Date; to: Date },
): Calendar {
  const calendar = config.calendar;
  const { today, googleArgs, outlookArgs } = CalendarReads.readFor(now, range);
  const cls = (title: string, fallback: string) =>
    classify(title, fallback, config) ?? fallback;

  const google = useFeed<CalendarEvent[]>(
    runtime,
    calendar?.google
      ? {
          server: "Google Calendar",
          tool: "list_events",
          args: googleArgs,
          accept: (d) =>
            googleEvents(d, {
              ...calendar.google!,
              via: calendar.google!.label,
              classify: cls,
            }),
          watch: CalendarReads.watch,
        }
      : null,
    "Google Calendar",
    today,
  );
  const outlook = useFeed<CalendarEvent[]>(
    runtime,
    calendar?.outlook
      ? {
          server: "Microsoft 365",
          tool: "outlook_calendar_search",
          args: outlookArgs,
          raw: true,
          accept: (d) =>
            outlookEvents(d, {
              ...calendar.outlook!,
              via: calendar.outlook!.label,
              classify: cls,
              home: calendar.timeZone,
            }),
          watch: CalendarReads.watch,
        }
      : null,
    "Microsoft 365",
    today,
  );

  const fromFeeds = CalendarReads.useFeedEvents(config, feeds, cls);

  const ready =
    !runtime.present ||
    CalendarReads.ready([
      { feed: google, on: Boolean(calendar?.google) },
      { feed: outlook, on: Boolean(calendar?.outlook) },
    ]);

  const events = useMemo(
    () =>
      ready
        ? mergeEvents(
            [google.data ?? [], outlook.data ?? [], fromFeeds, more],
            now,
            calendar?.samples?.client,
          )
        : null,
    [ready, google.data, outlook.data, fromFeeds, more, today],
  );

  return {
    events,
    errors: [
      ...CalendarReads.errors(
        google.failure,
        calendar?.google?.label,
        "Google Calendar",
      ),
      ...CalendarReads.errors(
        outlook.failure,
        calendar?.outlook?.label,
        "Microsoft 365",
      ),
    ],
    usingSamples: Boolean(events?.some((e) => e.sample)),
  };
}
