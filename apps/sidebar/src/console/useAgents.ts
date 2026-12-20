// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import {
  type HerdrTerminal,
  readAgents,
  readHerdr,
  withHerdr,
} from "@atlas/ui/console";
import { useMemo } from "react";

import type { SidebarClient } from "../config";
import { useFeed } from "../useFeed";
import { FailureWords } from "./failure-words";
import { Orchestrators } from "./orchestrators";
import { useLate } from "./useLate";

/** No terminals yet, one array for every render, so a memo keyed on it holds. */
const NONE: readonly HerdrTerminal[] = [];

/**
 * How often a read repeats: every 15 seconds while Agents is open, every
 * minute otherwise, with how long an answer counts as fresh at each pace.
 */
const pace = (fast: boolean, fastStale: number, slowStale: number) => ({
  refetchInterval: fast ? 15000 : 60000,
  cache: { staleTime: fast ? fastStale : slowStale, gcTime: 86400000 },
});

/**
 * Every agent from Atlas through the dashboard host, stored for the phone,
 * joined by name to Herdr's terminals on every machine. `fast` is
 * true while Agents is open; `herdrTick` reads the terminals again.
 * `clients` may name the agent that speaks for a client.
 */
export function useAgents(
  runtime: Runtime,
  fast: boolean,
  herdrTick: number,
  clients: readonly SidebarClient[] = [],
) {
  const feed = useFeed(
    runtime,
    {
      server: "host:dashboard",
      tool: "agents",
      path: "board/agents",
      accept: readAgents,
      watch: pace(fast, 10000, 30000),
    },
    "The dashboard host",
    fast ? "fast" : "slow",
  );
  const herdr = useFeed(
    runtime,
    {
      server: "host:dashboard",
      tool: "herdr_agents",
      path: "board/herdr",
      accept: readHerdr,
      watch: pace(fast, 2000, 2000),
    },
    "The dashboard host",
    `${fast ? "fast" : "slow"}:${herdrTick}`,
  );
  const all = useMemo(
    () =>
      feed.data || herdr.data
        ? withHerdr(
            Orchestrators.mark(feed.data?.agents ?? [], clients),
            herdr.data?.terminals ?? [],
            clients,
          )
        : null,
    [feed.data, herdr.data, clients],
  );
  const late = useLate(feed);
  const notes = [
    FailureWords.feed(feed, late, "the agent list"),
    herdr.error && !herdr.data
      ? `Herdr's terminals are not shown: ${herdr.error.text}`
      : null,
  ].filter((n): n is string => Boolean(n));
  return {
    /** The agents, with Herdr's; null while neither read has answered. */
    all,
    /** The agents as the list shows them: empty once the read failed or is late. */
    shown: all ?? (feed.failure || late ? [] : null),
    notes,
    /** Herdr's terminals as last read, for the Map to lay over its agents. */
    terminals: herdr.data?.terminals ?? NONE,
    /** Herdr's answer when it is a live read, not the stored snapshot, or null. */
    herdrLive: herdr.live ? herdr.data : null,
  };
}
