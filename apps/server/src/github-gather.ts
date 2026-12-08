/**
 * Gathers, for each backlog item, the GitHub issue and every pull request
 * the facts tie to it. An issue in the registry is open, and one with an
 * `issue_closed` event and no longer in the registry is closed. A pull
 * request in the registry is draft or open; one with a `merged` event is
 * merged, and one with a `closed` event and no merge is closed. A pull
 * request also belongs to every item whose issue it closes in the same
 * repository.
 */
import type {
  BacklogItem,
  TrackedIssue,
  TrackedPullRequest,
} from "@atlas/core";

import { checksOf } from "./github-labels";
import type { FinishedItem, GithubFacts, Matcher } from "./github-matcher";
import { issueUrl, pullRequestUrl, referenceKey } from "./github-references";

/** What `GET /api/health` reports about the registry's items. Counts only. */
export interface MatchCounts {
  items: number;
  /** Registry items that belong to at least one backlog item. */
  matched: number;
  /** Registry items of an Atlas client that belong to no backlog item. */
  unmatched: number;
  /** Registry items whose client is unset or not an Atlas client. */
  unknownClients: number;
}

/** A pull request that may be shown on an item, and whether it has finished. */
export interface PullRequestCandidate extends TrackedPullRequest {
  finished: boolean;
}

/** The issue of each item, and its pull requests by `referenceKey`, by item id. */
export interface Gathered {
  issues: Map<string, TrackedIssue>;
  pulls: Map<string, Map<string, PullRequestCandidate>>;
}

/** Nothing gathered yet. */
export function emptyGathered(): Gathered {
  return { issues: new Map(), pulls: new Map() };
}

function addPull(
  gathered: Gathered,
  item: BacklogItem,
  key: string,
  pull: PullRequestCandidate,
): void {
  const pulls = gathered.pulls.get(item.id) ?? new Map();
  gathered.pulls.set(item.id, pulls.set(key, pull));
}

/** Adds the open issues and pull requests in the registry, and counts its rows. */
export function gatherRegistry(
  match: Matcher,
  facts: GithubFacts,
  gathered: Gathered,
): MatchCounts {
  const counts: MatchCounts = {
    items: facts.registry.length,
    matched: 0,
    unmatched: 0,
    unknownClients: 0,
  };
  for (const row of facts.registry) {
    if (!match.known(row.client)) {
      counts.unknownClients += 1;
      continue;
    }
    const numbers =
      row.kind === "pr" ? [row.number, ...row.closes] : [row.number];
    const items = match.items(row.client, row.repo, numbers);
    if (items.length) counts.matched += 1;
    else counts.unmatched += 1;
    for (const item of items)
      if (row.kind === "issue")
        gathered.issues.set(item.id, {
          key: item.tracker?.key ?? `#${row.number}`,
          url: issueUrl(row.repo, row.number),
          state: "open",
        });
      else
        addPull(gathered, item, referenceKey(row.repo, row.number), {
          number: row.number,
          url: pullRequestUrl(row.repo, row.number),
          state: row.state === "DRAFT" ? "draft" : "open",
          checks: checksOf(row.ci),
          finished: false,
        });
  }
  return counts;
}

/** Adds the closed issues, on items the registry gave no issue. */
export function gatherClosedIssues(
  match: Matcher,
  facts: GithubFacts,
  gathered: Gathered,
): void {
  for (const closed of facts.closedIssues.values()) {
    if (!match.known(closed.client)) continue;
    for (const item of match.items(closed.client, closed.repository, [
      closed.number,
    ]))
      if (!gathered.issues.has(item.id))
        gathered.issues.set(item.id, {
          key: item.tracker?.key ?? `#${closed.number}`,
          url: issueUrl(closed.repository, closed.number),
          state: "closed",
        });
  }
}

/**
 * Adds the finished pull requests in one map, merged or closed. A closed
 * pull request that was also merged is left to the merged map.
 */
export function gatherFinishedPulls(
  match: Matcher,
  facts: GithubFacts,
  gathered: Gathered,
  state: "closed" | "merged",
): void {
  const finished: ReadonlyMap<string, FinishedItem> =
    state === "merged" ? facts.merged : facts.closedPullRequests;
  for (const [key, pull] of finished) {
    if (!match.known(pull.client)) continue;
    if (state === "closed" && facts.merged.has(key)) continue;
    const memory = facts.pullRequests.get(key);
    const numbers = [pull.number, ...(memory?.closes ?? [])];
    for (const item of match.items(pull.client, pull.repository, numbers))
      addPull(gathered, item, key, {
        number: pull.number,
        url: pullRequestUrl(pull.repository, pull.number),
        state,
        checks: checksOf(memory?.ci ?? null),
        finished: true,
      });
  }
}
