/**
 * What the reader knows about GitHub, and which backlog items it belongs
 * to. An item matches a GitHub issue or pull request when its tracker is
 * GitHub and its tracker address names the same repository and number,
 * compared without regard to case. Both sides must name the same Atlas
 * client.
 */
import type { BacklogItem, Dataset } from "@atlas/core";

import type { CiState, EventLine, RegistryItem } from "./github-contract";
import { parseGithubUrl, referenceKey } from "./github-references";

/** A pull request or issue that has left the registry: merged, or closed. */
export interface FinishedItem {
  /** `owner/name`, as gh-events wrote it. */
  repository: string;
  number: number;
  client: string | null;
}

/** What the last pull request read showed: the issues it closes, and its checks. */
export interface PullRequestMemory {
  closes: readonly number[];
  ci: CiState | null;
}

/** Everything the reader knows, from the registry and from the events read. */
export interface GithubFacts {
  /** The open items in the latest registry of a known version. */
  registry: readonly RegistryItem[];
  /** Merged pull requests, by `referenceKey`. */
  merged: ReadonlyMap<string, FinishedItem>;
  /** Pull requests closed without merging, by `referenceKey`. */
  closedPullRequests: ReadonlyMap<string, FinishedItem>;
  /** Closed issues, by `referenceKey`. */
  closedIssues: ReadonlyMap<string, FinishedItem>;
  /** Every pull request seen in a registry, by `referenceKey`. */
  pullRequests: ReadonlyMap<string, PullRequestMemory>;
}

/** The facts before anything has been read. */
export const noFacts: GithubFacts = {
  registry: [],
  merged: new Map(),
  closedPullRequests: new Map(),
  closedIssues: new Map(),
  pullRequests: new Map(),
};

/** Items tracked on GitHub, by the `referenceKey` of their tracker address. */
function indexItems(dataset: Dataset): Map<string, BacklogItem[]> {
  const index = new Map<string, BacklogItem[]>();
  for (const item of dataset.items) {
    if (item.tracker?.system !== "github") continue;
    const reference = parseGithubUrl(item.tracker.url);
    if (!reference) continue;
    const key = referenceKey(reference.repository, reference.number);
    index.set(key, [...(index.get(key) ?? []), item]);
  }
  return index;
}

/** Which items of one dataset a repository and numbers belong to. */
export interface Matcher {
  /** Whether a row's client is an Atlas client. */
  known(client: string | null): client is string;
  /** The client's items whose tracker names one of the numbers in the repository. */
  items(
    client: string,
    repository: string,
    numbers: readonly number[],
  ): BacklogItem[];
}

/** A matcher over one dataset. */
export function matcher(dataset: Dataset): Matcher {
  const clients = new Set(dataset.clients.map((client) => client.id));
  const index = indexItems(dataset);
  return {
    known: (client: string | null): client is string =>
      client !== null && clients.has(client),
    items(client, repository, numbers) {
      const found = new Map<string, BacklogItem>();
      for (const number of numbers)
        for (const item of index.get(referenceKey(repository, number)) ?? [])
          if (item.clientId === client) found.set(item.id, item);
      return [...found.values()];
    },
  };
}

/** The ids of the backlog items an `events.jsonl` line is about. */
export function itemsForEvent(
  dataset: Dataset,
  line: Pick<EventLine, "kind" | "repo" | "number" | "client">,
  facts: GithubFacts,
): string[] {
  const match = matcher(dataset);
  if (!match.known(line.client)) return [];
  const numbers =
    line.kind === "pr"
      ? [
          line.number,
          ...(facts.pullRequests.get(referenceKey(line.repo, line.number))
            ?.closes ?? []),
        ]
      : [line.number];
  return match.items(line.client, line.repo, numbers).map((item) => item.id);
}
