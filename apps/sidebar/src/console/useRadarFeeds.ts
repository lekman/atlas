// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import type { DayView } from "@atlas/starmap-ui";
import type { RadarFinance } from "@atlas/ui/console";

import { useState } from "react";

import { useFeed } from "../useFeed";
import { DayReportReader } from "./day-report";
import { FinancePack } from "./finance-pack";
import { type FinanceOpening, FinanceRefresh } from "./finance-refresh";

/** The page's client key for each task database client, keeping only text. */
const readSystems = (value: unknown): Record<string, string> =>
  typeof value === "object" && value !== null
    ? Object.fromEntries(
        Object.entries(value).filter(
          (pair): pair is [string, string] => typeof pair[1] === "string",
        ),
      )
    : {};

/** The host's answer to atlas_day, checked: today, or null, and the client keys. */
const readDay = (
  value: unknown,
): { day: DayView | null; systems: Record<string, string> } | null =>
  typeof value === "object" && value !== null
    ? {
        day: DayReportReader.read((value as { day?: unknown }).day),
        systems: readSystems((value as { systems?: unknown }).systems),
      }
    : null;

/** The host's answer to admin_pack, checked: the pack in Radar's shape, or null. */
const readFinance = (
  value: unknown,
): { finance: RadarFinance | null } | null =>
  typeof value === "object" && value !== null
    ? { finance: FinancePack.read(value) }
    : null;

/**
 * Radar's own reads from the dashboard host, while Radar is open: today in
 * the day report every minute, and Admin's finance pack every five. The
 * pack is real money, so it has no stored copy, the host may not answer it
 * from a cache, and the Atlas server refuses to pass it on: on a device
 * that reaches the host only through the server, Finance stays hidden.
 * The day is also read while `dayOpen` says another section shows it, as
 * Missions does; the pack is read only while Radar is open.
 */
export function useRadarFeeds(runtime: Runtime, open: boolean, dayOpen = open) {
  const day = useFeed(
    runtime,
    dayOpen
      ? {
          server: "host:dashboard",
          tool: "atlas_day",
          accept: readDay,
          watch: { refetchInterval: 60000 },
        }
      : null,
    "The dashboard host",
    dayOpen ? "radar-day" : "",
  );
  const finance = useFeed(
    runtime,
    open
      ? {
          server: "host:dashboard",
          tool: "admin_pack",
          accept: readFinance,
          watch: {
            refetchInterval: 300000,
            cache: { staleTime: 0, gcTime: 0 },
          },
        }
      : null,
    "The dashboard host",
    open ? "radar-finance" : "",
  );
  // When Radar last opened, taken in the render where it opens, so what is kept from before shows as refreshing at once.
  const [last, setLast] = useState<FinanceOpening>({
    open: false,
    at: 0,
    failure: null,
  });
  const opening = FinanceRefresh.opening(
    last,
    open,
    Date.now(),
    finance.failure,
  );
  if (opening !== last) setLast(opening);
  const refreshing = FinanceRefresh.refreshing(open, finance, opening);
  return {
    /** Today in the day report, or null before it is read or when there is none. */
    day: day.data?.day ?? null,
    /** The page's client key for a task database client, or the id itself. */
    dayClient: (clientId: string) => day.data?.systems[clientId] ?? clientId,
    /** What to say in place of the day while it is read or after it failed; null once it has answered. */
    // A failure useFeed keeps quiet, such as no server here, still ends the wait when nothing is stored.
    dayNote: day.error
      ? `The day report could not be read. ${day.error.text}`
      : day.data === null
        ? day.failure
          ? "The day report could not be read here."
          : "Reading the day report…"
        : null,
    /** Why the day could not be read, in words, or null. */
    dayError: day.error?.text ?? null,
    /** Admin's pack, or null when there is none or it cannot be read here; the last pack read stays while a read fails. */
    finance: finance.data?.finance ?? null,
    /** Why the last read of the pack failed, in words, or null when it answered, or while the first read since Radar opened is on its way. */
    financeError: refreshing ? null : (finance.error?.text ?? null),
    /** Whether the pack shown was read before Radar last opened, while a new read is on its way. */
    financeRefreshing: refreshing,
  };
}
