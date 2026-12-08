/**
 * What `GET /api/health` reports about GitHub. The health holds counts
 * only, never a repository, a number or a client.
 */
import type { Dataset } from "@atlas/core";

import { isStale } from "./github-contract";
import { resolveGithub } from "./github-matching";
import { factsOf } from "./github-reader-memory";
import type { ReaderState } from "./github-reader-state";
import { lastEventAt } from "./github-reader-store";

/** What `GET /api/health` reports about GitHub. Counts only, never a repository or a number. */
export interface GithubHealth {
  source: "gh-events" | "none";
  /** The latest read gave a registry Atlas can use, and every account's latest poll worked. */
  ok: boolean;
  /** The registry's `generatedAt` is older than three poll intervals. */
  stale: boolean;
  /** Why the registry is not in use, such as a version Atlas does not know. */
  error: string | null;
  /** Registry items, matched or not. */
  items: number;
  matched: number;
  unmatched: number;
  unknownClients: number;
  /** Registry items left out in the latest read because a value did not match the contract. */
  skipped: number;
  /** Lines and registry changes recorded as signals since the server started, matched or not. */
  signals: number;
  /** `events.jsonl` lines recorded as Atlas events since the server started. */
  eventsApplied: number;
  /** Lines since the server started that matched no backlog item, or named no Atlas client. */
  eventsUnmatched: number;
  /** Lines since the server started with a value or an event Atlas does not know. */
  eventsSkipped: number;
  /** Lines since the server started with a line version Atlas does not know. */
  eventsRefused: number;
  /** When the poll that saw the latest recorded event ran, or `null`. */
  lastEventAt: string | null;
}

/** The health reported when no GitHub state folder is configured. */
export const noGithubSource: GithubHealth = {
  source: "none",
  ok: true,
  stale: false,
  error: null,
  items: 0,
  matched: 0,
  unmatched: 0,
  unknownClients: 0,
  skipped: 0,
  signals: 0,
  eventsApplied: 0,
  eventsUnmatched: 0,
  eventsSkipped: 0,
  eventsRefused: 0,
  lastEventAt: null,
};

/** The health of one reader, with the registry's items matched against `dataset`. */
export function readerHealth(
  state: ReaderState,
  dataset: Dataset,
): GithubHealth {
  const { registry, counts } = state;
  const { counts: matches } = resolveGithub(
    dataset,
    factsOf(state.memory, registry),
  );
  const current = state.now();
  return {
    source: "gh-events",
    ok:
      registry !== undefined &&
      state.registryError === null &&
      registry.accountsStale === 0,
    stale: registry ? isStale(registry, current) : false,
    error: state.registryError,
    ...matches,
    skipped: registry?.skipped ?? 0,
    signals: counts.signals,
    eventsApplied: counts.applied,
    eventsUnmatched: counts.unmatched,
    eventsSkipped: counts.skipped,
    eventsRefused: counts.refused,
    lastEventAt: lastEventAt(state.database),
  };
}
