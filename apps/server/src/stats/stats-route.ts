import type { AtlasDatabase } from "../database";
import {
  CallerRefused,
  identify,
  tailscaleNodeLookup,
  type Caller,
  type NodeLookup,
} from "../identity";
import { everyClient } from "../machines";
import type { StatsService } from "./stats-service";

/** What the route needs: who may call it, and where the stats come from. */
export interface StatsRouteOptions {
  database: AtlasDatabase;
  service: StatsService;
  /** Refuse callers that are neither a machine with a token nor a person named by Tailscale Serve. */
  requireTokens?: boolean;
  /** How a caller's address becomes a Tailscale node. `tailscale whois` by default. */
  lookupNode?: NodeLookup;
  /** Where one-line notices go. `console.log` by default. */
  log?: (line: string) => void;
}

/** `GET /api/stats`, answered before the rest of the API. */
export interface StatsRoute {
  /** The stats for `GET /api/stats`, or `undefined` for any other request. */
  handle(
    request: Request,
    socketAddress?: string,
  ): Promise<Response | undefined>;
}

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

/**
 * The map's stats over HTTP. Callers are let in as the rest of the API
 * lets them in: the stats count every client, so a machine limited to
 * some clients is refused, and with tokens required so is anyone unnamed.
 */
export class StatsRoutes {
  /** The route over a stats service. */
  static create({
    database,
    service,
    requireTokens = false,
    lookupNode = tailscaleNodeLookup(),
    log = console.log,
  }: StatsRouteOptions): StatsRoute {
    return {
      async handle(request, socketAddress) {
        if (new URL(request.url).pathname !== "/api/stats") return undefined;
        if (request.method !== "GET") return json({ error: "use GET" }, 405);
        let caller: Caller;
        try {
          caller = await identify(request, socketAddress, database, lookupNode);
        } catch (error) {
          if (error instanceof CallerRefused)
            return json({ error: error.message }, 401);
          throw error;
        }
        const refusal = StatsRoutes.refusal(caller, requireTokens);
        if (refusal) return refusal;
        try {
          return json(await service.read());
        } catch {
          log("stats unreadable: the task database did not answer");
          return json({ error: "the stats cannot be read now" }, 503);
        }
      },
    };
  }

  /** The answer for a caller that may not see every client, or undefined to let it in. */
  static refusal(caller: Caller, requireTokens: boolean): Response | undefined {
    const seesEverything =
      caller.kind === "person" ||
      (caller.kind === "machine" &&
        caller.machine.clients.includes(everyClient));
    if (!(requireTokens || caller.kind === "machine") || seesEverything)
      return undefined;
    return caller.kind === "anonymous"
      ? json(
          { error: "sign in through Tailscale Serve or send a machine token" },
          401,
        )
      : json({ error: "this machine may not see every client" }, 403);
  }
}
