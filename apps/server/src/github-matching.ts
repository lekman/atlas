/**
 * Matches what gh-events knows about pull requests and issues to Atlas
 * backlog items, and turns it into development tracking and event text.
 * Pure: the reader in `github-reader.ts` gathers the facts and calls these.
 *
 * An item matches a GitHub issue or pull request when its tracker is
 * GitHub and its tracker address names the same repository and number,
 * compared without regard to case. A pull request also belongs to every
 * item whose issue it closes in the same repository. Both sides must name
 * the same Atlas client: a row whose client is unset or is not an Atlas
 * client is counted as unknown and never shown. The addresses, the
 * matcher, the gathering and the event text live in their own files and
 * are exported from here.
 */
import type { Dataset, DevelopmentTracking } from "@atlas/core";

import {
  emptyGathered,
  gatherClosedIssues,
  gatherFinishedPulls,
  gatherRegistry,
  type Gathered,
  type MatchCounts,
} from "./github-gather";
import { type GithubFacts, matcher } from "./github-matcher";

export type { MatchCounts } from "./github-gather";
export { checksOf, eventText } from "./github-labels";
export {
  itemsForEvent,
  noFacts,
  type FinishedItem,
  type GithubFacts,
  type PullRequestMemory,
} from "./github-matcher";
export {
  parseGithubUrl,
  referenceKey,
  type GithubReference,
} from "./github-references";

/** The development tracking the facts give, and the registry's counts. */
export interface Resolution {
  /** The real development tracking of every item the facts match, by item id. */
  development: Map<string, DevelopmentTracking>;
  counts: MatchCounts;
}

/**
 * The tracking of each gathered item. When several pull requests belong to
 * an item, one still open wins over a finished one, then the highest number.
 */
function chooseTracking(gathered: Gathered): Map<string, DevelopmentTracking> {
  const development = new Map<string, DevelopmentTracking>();
  const { issues, pulls } = gathered;
  for (const id of new Set([...issues.keys(), ...pulls.keys()])) {
    const issue = issues.get(id);
    const [chosen] = [...(pulls.get(id)?.values() ?? [])].sort(
      (left, right) =>
        Number(left.finished) - Number(right.finished) ||
        right.number - left.number,
    );
    const tracking: DevelopmentTracking = {};
    if (issue) tracking.issue = issue;
    if (chosen) {
      const { finished: _finished, ...pullRequest } = chosen;
      tracking.pullRequest = pullRequest;
    }
    development.set(id, tracking);
  }
  return development;
}

/**
 * The development tracking the facts give each backlog item, and the
 * registry's counts. See `github-gather.ts` for the states, and
 * `chooseTracking` for which pull request an item shows. The contract has
 * no branch names, so `branch` is never set.
 */
export function resolveGithub(
  dataset: Dataset,
  facts: GithubFacts,
): Resolution {
  const match = matcher(dataset);
  const gathered = emptyGathered();
  const counts = gatherRegistry(match, facts, gathered);
  gatherClosedIssues(match, facts, gathered);
  gatherFinishedPulls(match, facts, gathered, "closed");
  gatherFinishedPulls(match, facts, gathered, "merged");
  return { development: chooseTracking(gathered), counts };
}

/**
 * The dataset with real development tracking on every item the facts
 * match. It replaces whatever tracking the item had; other items, and the
 * dataset passed in, are left as they are.
 */
export function withGithubDevelopment(
  dataset: Dataset,
  development: ReadonlyMap<string, DevelopmentTracking>,
): Dataset {
  if (development.size === 0) return dataset;
  return {
    ...dataset,
    items: dataset.items.map((item) => {
      const tracking = development.get(item.id);
      return tracking ? { ...item, development: tracking } : item;
    }),
  };
}
