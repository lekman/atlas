import { describe, expect, test } from "bun:test";

import {
  facts,
  matchingData,
  matchingItems,
  pullRequest,
  registryItem,
  repository,
} from "../tests/fixtures/github";
import {
  emptyGathered,
  gatherClosedIssues,
  gatherFinishedPulls,
  gatherRegistry,
} from "./github-gather";
import { matcher } from "./github-matcher";
import { referenceKey } from "./github-references";

const match = matcher(matchingData);
const { issue: issueItem } = matchingItems;
const finished = (number: number) =>
  new Map([
    [
      referenceKey(repository, number),
      { repository, number, client: "ashgrove" },
    ],
  ]);

describe("gathering the registry", () => {
  test("adds open issues and pull requests, and counts every row", () => {
    const gathered = emptyGathered();
    const counts = gatherRegistry(
      match,
      facts({
        registry: [
          registryItem(),
          pullRequest({ closes: [7], state: "DRAFT" }),
          registryItem({ number: 31, client: null }),
          registryItem({ number: 33 }),
        ],
      }),
      gathered,
    );
    expect(counts).toEqual({
      items: 4,
      matched: 2,
      unmatched: 1,
      unknownClients: 1,
    });
    expect(gathered.issues.get(issueItem.id)?.state).toBe("open");
    expect(
      gathered.pulls.get(issueItem.id)?.get(referenceKey(repository, 12)),
    ).toEqual({
      number: 12,
      url: "https://github.com/example-org/sample-app/pull/12",
      state: "draft",
      checks: "pending",
      finished: false,
    });
  });
});

describe("gathering closed issues", () => {
  test("keeps an issue the registry still shows as open", () => {
    const gathered = emptyGathered();
    const known = facts({
      registry: [registryItem()],
      closedIssues: finished(7),
    });
    gatherRegistry(match, known, gathered);
    gatherClosedIssues(match, known, gathered);
    expect(gathered.issues.get(issueItem.id)?.state).toBe("open");
  });

  test("adds a closed issue the registry no longer shows", () => {
    const gathered = emptyGathered();
    gatherClosedIssues(match, facts({ closedIssues: finished(7) }), gathered);
    expect(gathered.issues.get(issueItem.id)).toEqual({
      key: "#7",
      url: "https://github.com/example-org/sample-app/issues/7",
      state: "closed",
    });
  });
});

describe("gathering finished pull requests", () => {
  const pullRequests = new Map([
    [referenceKey(repository, 12), { closes: [7], ci: "SUCCESS" as const }],
  ]);

  test("adds a merged pull request through the issues it closed", () => {
    const gathered = emptyGathered();
    gatherFinishedPulls(
      match,
      facts({ merged: finished(12), pullRequests }),
      gathered,
      "merged",
    );
    expect(
      gathered.pulls.get(issueItem.id)?.get(referenceKey(repository, 12)),
    ).toEqual({
      number: 12,
      url: "https://github.com/example-org/sample-app/pull/12",
      state: "merged",
      checks: "passing",
      finished: true,
    });
  });

  test("leaves a closed pull request that was also merged to the merged map", () => {
    const gathered = emptyGathered();
    gatherFinishedPulls(
      match,
      facts({
        merged: finished(12),
        closedPullRequests: finished(12),
        pullRequests,
      }),
      gathered,
      "closed",
    );
    expect(gathered.pulls.size).toBe(0);
  });

  test("adds a pull request closed without merging, with no checks it never had", () => {
    const gathered = emptyGathered();
    gatherFinishedPulls(
      match,
      facts({ closedPullRequests: finished(20) }),
      gathered,
      "closed",
    );
    expect(
      gathered.pulls
        .get(matchingItems.pull.id)
        ?.get(referenceKey(repository, 20)),
    ).toMatchObject({ state: "closed", checks: "none", finished: true });
  });
});
