import { describeError, type RuntimeError } from "@atlas/runtime";
import { type CalendarEvent, feedEvents } from "@atlas/ui/sidebar";
import { useMemo } from "react";

import type { SidebarConfig } from "./config";

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** How the calendar is read: the days to ask for, the feeds the Mac stores, and failures in words. */
export class CalendarReads {
  /** Read every five minutes; the host may answer from its cache for a minute. */
  static watch = {
    refetchInterval: 5 * 60000,
    cache: { staleTime: 60000, gcTime: 6 * 3600000 },
  };

  /**
   * Whether the calendar can show its events: a calendar set up has
   * answered, with events or a failure. One not set up never counts, so it
   * cannot show an empty week while the other still reads; with none set
   * up, the calendar is ready at once.
   */
  static ready(
    calendars: ReadonlyArray<{
      feed: { data: unknown; failure: unknown };
      on: boolean;
    }>,
  ): boolean {
    const on = calendars.filter((c) => c.on);
    return (
      on.length === 0 ||
      on.some((c) => c.feed.data !== null || c.feed.failure !== null)
    );
  }

  /** A calendar's failure in words, as a list of none or one, for the errors the calendar gives. */
  static errors(
    failure: RuntimeError | null,
    label: string | undefined,
    connector: string,
  ): Array<{ text: string; tone: "warn" | "err" }> {
    const error = CalendarReads.errorOf(failure, label ?? "", connector);
    return error ? [error] : [];
  }

  /** A calendar's failure in words, with its label; a connector that is unavailable for now only warns. */
  static errorOf(
    failure: RuntimeError | null,
    label: string,
    connector: string,
  ): { text: string; tone: "warn" | "err" } | null {
    return failure
      ? {
          text: `${label}: ${describeError(failure, connector)}`,
          tone:
            failure.code === "server_unavailable"
              ? ("warn" as const)
              : ("err" as const),
        }
      : null;
  }

  /** The client feeds the Mac's sync stores, as events, read again only when the stored copy changes. */
  static useFeedEvents(
    config: SidebarConfig,
    feeds: unknown,
    cls: (title: string, fallback: string) => string,
  ): CalendarEvent[] {
    const known = (key: string) => config.clients.some((c) => c.key === key);
    const nameOf = (key: string) =>
      config.clients.find((c) => c.key === key)?.name ?? "Other";
    const feedList = (feeds as { items?: unknown } | null)?.items;
    return useMemo(
      () =>
        feedEvents(feedList, {
          known,
          nameOf,
          mixed: config.calendar?.mixedFeeds ?? [],
          classify: cls,
        }),
      // biome-ignore lint/correctness/useExhaustiveDependencies: the config is fixed for the page's life.
      [feedList],
    );
  }

  /**
   * The days to ask the connectors for, `range` or the next seven, and the
   * key that restarts the watches with a new day or a new range.
   */
  static readFor(now: Date, range?: { from: Date; to: Date }) {
    const t0 = range?.from ?? startOfDay(now);
    const t7 = range?.to ?? new Date(new Date(t0).setDate(t0.getDate() + 7));
    return {
      today: `${dayKey(now)}|${dayKey(t0)}|${dayKey(t7)}`,
      /** Google Calendar's list_events arguments. */
      googleArgs: {
        startTime: t0.toISOString(),
        endTime: t7.toISOString(),
        orderBy: "startTime",
        pageSize: 100,
      },
      /** Microsoft 365's outlook_calendar_search arguments. */
      outlookArgs: {
        query: "*",
        afterDateTime: dayKey(t0),
        beforeDateTime: dayKey(t7),
        order: "oldest",
        limit: 25,
      },
    };
  }
}
