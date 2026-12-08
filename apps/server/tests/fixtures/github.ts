/**
 * Invented GitHub rows and backlog items for the tests of the gh-events
 * reader and the matching: one repository, the Ashgrove client.
 */
import { BacklogItem, Dataset } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { noFacts, type GithubFacts, type RegistryItem } from "../../src";

/** The commit every invented pull request points at. */
export const sha = "0123456789abcdef0123456789abcdef01234567";

/** The invented repository. */
export const repository = "example-org/sample-app";

/** An invented registry item, open, with the values given. */
export function registryItem(values: Partial<RegistryItem> = {}): RegistryItem {
  return {
    kind: "issue",
    repo: repository,
    number: 7,
    client: "ashgrove",
    state: "OPEN",
    review: null,
    ci: null,
    mergeable: null,
    sha: null,
    closes: [],
    since: "2026-10-24T09:00:00.000Z",
    ...values,
  };
}

/** An invented open pull request, number 12, with the values given. */
export function pullRequest(values: Partial<RegistryItem> = {}): RegistryItem {
  return registryItem({
    kind: "pr",
    number: 12,
    review: "REVIEW_REQUIRED",
    ci: "PENDING",
    mergeable: "MERGEABLE",
    sha,
    ...values,
  });
}

/** An invented backlog item tracked at the GitHub address given. */
export function tracked(
  id: string,
  url: string,
  clientId = "ashgrove",
): BacklogItem {
  return BacklogItem.parse({
    id,
    clientId,
    title: "Retry the failed webhook deliveries",
    state: "doing",
    priority: "normal",
    tracker: { system: "github", key: `#${url.split("/").pop()}`, url },
    classification: "internal",
    boundary: "home-server",
  });
}

/** The sample dataset with the items given added. */
export const dataset = (items: BacklogItem[]): Dataset =>
  Dataset.parse({
    ...sampleDataset,
    items: [...sampleDataset.items, ...items],
  });

/** No facts but the values given. */
export const facts = (values: Partial<GithubFacts>): GithubFacts => ({
  ...noFacts,
  ...values,
});

/** One issue item, one pull request item, and one item of another client. */
export const matchingItems = {
  issue: tracked(
    "webhook-retries-issue",
    "https://github.com/Example-Org/Sample-App/issues/7",
  ),
  pull: tracked(
    "webhook-retries-pull",
    "https://github.com/example-org/sample-app/pull/20",
  ),
  otherClient: tracked(
    "kestrel-issue",
    "https://github.com/example-org/sample-app/issues/30",
    "kestrel",
  ),
};

/** The sample dataset with the three matching items. */
export const matchingData = dataset(Object.values(matchingItems));
