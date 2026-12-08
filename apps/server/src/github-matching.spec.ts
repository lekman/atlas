import { describe, expect, test } from "bun:test";

import {
  dataset,
  facts,
  matchingData as data,
  matchingItems,
  pullRequest,
  registryItem,
  repository,
} from "../tests/fixtures/github";
import { resolveGithub, withGithubDevelopment } from "./github-matching";
import { referenceKey } from "./github-references";

describe("matching to backlog items", () => {
  const { issue: issueItem, pull: pullItem } = matchingItems;

  test("matches an issue by repository and number, whatever the case", () => {
    const { development, counts } = resolveGithub(
      data,
      facts({ registry: [registryItem()] }),
    );
    expect(development.get(issueItem.id)).toEqual({
      issue: {
        key: "#7",
        url: "https://github.com/example-org/sample-app/issues/7",
        state: "open",
      },
    });
    expect(counts).toEqual({
      items: 1,
      matched: 1,
      unmatched: 0,
      unknownClients: 0,
    });
  });

  test("matches a pull request through the issues it closes", () => {
    const { development } = resolveGithub(
      data,
      facts({
        registry: [registryItem(), pullRequest({ closes: [7], ci: "FAILURE" })],
      }),
    );
    expect(development.get(issueItem.id)?.pullRequest).toEqual({
      number: 12,
      url: "https://github.com/example-org/sample-app/pull/12",
      state: "open",
      checks: "failing",
    });
    expect(development.get(issueItem.id)?.branch).toBeUndefined();
  });

  test("matches a pull request that is the item's own tracker address", () => {
    const { development } = resolveGithub(
      data,
      facts({
        registry: [pullRequest({ number: 20, state: "DRAFT", ci: null })],
      }),
    );
    expect(development.get(pullItem.id)).toEqual({
      pullRequest: {
        number: 20,
        url: "https://github.com/example-org/sample-app/pull/20",
        state: "draft",
        checks: "none",
      },
    });
  });

  test("never matches across clients, and counts unknown clients", () => {
    const { development, counts } = resolveGithub(
      data,
      facts({
        registry: [
          registryItem({ number: 30 }),
          registryItem({ number: 31, client: null }),
          registryItem({ number: 32, client: "not-a-client" }),
          registryItem({ number: 33 }),
        ],
      }),
    );
    expect(development.size).toBe(0);
    expect(counts).toEqual({
      items: 4,
      matched: 0,
      unmatched: 2,
      unknownClients: 2,
    });
  });

  test("shows a closed issue and a merged pull request after they leave the registry", () => {
    const { development } = resolveGithub(
      data,
      facts({
        closedIssues: new Map([
          [
            referenceKey(repository, 7),
            { repository, number: 7, client: "ashgrove" },
          ],
        ]),
        merged: new Map([
          [
            referenceKey(repository, 12),
            { repository, number: 12, client: "ashgrove" },
          ],
        ]),
        pullRequests: new Map([
          [referenceKey(repository, 12), { closes: [7], ci: "SUCCESS" }],
        ]),
      }),
    );
    expect(development.get(issueItem.id)).toEqual({
      issue: {
        key: "#7",
        url: "https://github.com/example-org/sample-app/issues/7",
        state: "closed",
      },
      pullRequest: {
        number: 12,
        url: "https://github.com/example-org/sample-app/pull/12",
        state: "merged",
        checks: "passing",
      },
    });
  });

  test("prefers an open pull request to a merged one, then the highest number", () => {
    const merged = new Map([
      [
        referenceKey(repository, 15),
        { repository, number: 15, client: "ashgrove" },
      ],
    ]);
    const pullRequests = new Map([
      [referenceKey(repository, 15), { closes: [7], ci: null }],
    ]);
    const { development } = resolveGithub(
      data,
      facts({
        registry: [
          pullRequest({ number: 12, closes: [7] }),
          pullRequest({ number: 14, closes: [7] }),
        ],
        merged,
        pullRequests,
      }),
    );
    expect(development.get(issueItem.id)?.pullRequest?.number).toBe(14);
  });

  test("lays real tracking over the dataset, replacing what an item had", () => {
    const withFake = dataset([
      { ...issueItem, development: { branch: { name: "invented/branch" } } },
    ]);
    const { development } = resolveGithub(
      withFake,
      facts({ registry: [registryItem()] }),
    );
    const laid = withGithubDevelopment(withFake, development);
    expect(
      laid.items.find((item) => item.id === issueItem.id)?.development,
    ).toEqual(development.get(issueItem.id));
    expect(withFake.items.at(-1)?.development?.branch?.name).toBe(
      "invented/branch",
    );
  });

  test("leaves the dataset as it is when nothing matches", () => {
    expect(withGithubDevelopment(data, new Map())).toBe(data);
  });
});
