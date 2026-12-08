import { describe, expect, test } from "bun:test";

import {
  facts,
  matchingData,
  matchingItems,
  repository,
  sha,
} from "../tests/fixtures/github";
import { itemsForEvent, matcher, noFacts } from "./github-matcher";
import { referenceKey } from "./github-references";

describe("the matcher", () => {
  const match = matcher(matchingData);

  test("knows only Atlas clients", () => {
    expect(match.known("ashgrove")).toBe(true);
    expect(match.known("not-a-client")).toBe(false);
    expect(match.known(null)).toBe(false);
  });

  test("finds a client's items by repository and number, whatever the case", () => {
    expect(
      match
        .items("ashgrove", "EXAMPLE-ORG/sample-app", [7, 20])
        .map((item) => item.id),
    ).toEqual([matchingItems.issue.id, matchingItems.pull.id]);
  });

  test("never finds another client's item", () => {
    expect(match.items("ashgrove", repository, [30])).toEqual([]);
    expect(
      match.items("kestrel", repository, [30]).map((item) => item.id),
    ).toEqual([matchingItems.otherClient.id]);
  });
});

describe("the items an event line is about", () => {
  const line = {
    v: 1 as const,
    key: "k",
    kind: "pr" as const,
    event: "merged" as const,
    repo: "EXAMPLE-ORG/sample-app",
    number: 12,
    client: "ashgrove",
    sha,
    at: "2026-10-24T11:00:00.000Z",
  };
  const known = facts({
    pullRequests: new Map([
      [referenceKey(repository, 12), { closes: [7], ci: null }],
    ]),
  });

  test("include the items a pull request closes", () => {
    expect(itemsForEvent(matchingData, line, known)).toEqual([
      matchingItems.issue.id,
    ]);
  });

  test("are none without facts, or without a known client", () => {
    expect(itemsForEvent(matchingData, line, noFacts)).toEqual([]);
    expect(
      itemsForEvent(matchingData, { ...line, client: null }, known),
    ).toEqual([]);
  });

  test("of an issue are the items it is the tracker of", () => {
    expect(
      itemsForEvent(matchingData, { ...line, kind: "issue", number: 7 }, known),
    ).toEqual([matchingItems.issue.id]);
  });
});
