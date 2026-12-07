import { StatCalendar, type CommanderDay } from "@atlas/core";

import type { AtlasDatabase } from "../database";
import {
  CallerRefused,
  identify,
  tailscaleNodeLookup,
  type NodeLookup,
} from "../identity";
import { StatsRoutes } from "../stats/stats-route";

/** What the route needs: who may call it, and where days come from. */
export interface DayRouteOptions {
  database: AtlasDatabase;
  /** The day, or null when it has none. */
  read: (date: string) => Promise<CommanderDay | null>;
  /** The operator's time zone, which decides what today is. */
  timeZone: string;
  requireTokens?: boolean;
  lookupNode?: NodeLookup;
  /** Where one-line notices go. `console.log` by default. */
  log?: (line: string) => void;
  /** The current instant. Now by default. */
  now?: () => Date;
}

/** `GET /api/day`, answered before the rest of the API. */
export interface DayRoute {
  /** The day for `GET /api/day`, or `undefined` for any other request. */
  handle(
    request: Request,
    socketAddress?: string,
  ): Promise<Response | undefined>;
}

const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

/**
 * One day of the day report over HTTP: `?date=YYYY-MM-DD`, or today in the
 * operator's time zone. A day with no file answers `{ date, day: null }`.
 * Callers are let in as for the stats, since a day names every client.
 */
export class DayRoutes {
  /** The route over a day reader. */
  static create({
    database,
    read,
    timeZone,
    requireTokens = false,
    lookupNode = tailscaleNodeLookup(),
    log = console.log,
    now = () => new Date(),
  }: DayRouteOptions): DayRoute {
    return {
      async handle(request, socketAddress) {
        const url = new URL(request.url);
        if (url.pathname !== "/api/day") return undefined;
        if (request.method !== "GET") return json({ error: "use GET" }, 405);
        try {
          const caller = await identify(
            request,
            socketAddress,
            database,
            lookupNode,
          );
          const refusal = StatsRoutes.refusal(caller, requireTokens);
          if (refusal) return refusal;
        } catch (error) {
          if (error instanceof CallerRefused)
            return json({ error: error.message }, 401);
          throw error;
        }
        const date =
          url.searchParams.get("date") ?? StatCalendar.dayIn(now(), timeZone);
        if (!DayRoutes.isDay(date))
          return json({ error: "date must be a day, YYYY-MM-DD" }, 400);
        try {
          return json({ date, day: await read(date) });
        } catch {
          log("day unreadable: the day export failed or broke the contract");
          return json({ error: "the day cannot be read now" }, 503);
        }
      },
    };
  }

  /** Whether the text is a real calendar day as YYYY-MM-DD, so 2026-02-30 is not. */
  static isDay(text: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const time = Date.parse(`${text}T00:00:00Z`);
    return (
      !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text
    );
  }
}
