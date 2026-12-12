import { describe, expect, test } from "bun:test";
import { PullRequests } from "./pull-requests";

/** A pull request node as GitHub's GraphQL answers it. */
const node = (fields: Record<string, unknown> = {}) => ({
  number: 12,
  title: "Move the depot list",
  url: "https://github.com/kestrel-freight/depot/pull/12",
  state: "OPEN",
  isDraft: false,
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-02T10:00:00Z",
  mergedAt: null,
  closedAt: null,
  additions: 10,
  deletions: 2,
  changedFiles: 3,
  author: { login: "scout" },
  repository: { nameWithOwner: "kestrel-freight/depot" },
  mergeable: "CONFLICTING",
  mergeStateStatus: "DIRTY",
  reviewDecision: "CHANGES_REQUESTED",
  commits: { nodes: [{ commit: { statusCheckRollup: { state: "FAILURE" } } }] },
  reviewThreads: {
    nodes: [
      {
        isResolved: false,
        comments: { nodes: [{ author: { login: "reviewer" } }] },
      },
      {
        isResolved: false,
        comments: { nodes: [{ author: { login: "scout" } }] },
      },
      {
        isResolved: true,
        comments: { nodes: [{ author: { login: "reviewer" } }] },
      },
    ],
  },
  ...fields,
});

describe("PullRequests.from", () => {
  test("maps a pull request to what the console draws", () => {
    expect(PullRequests.from(node())).toEqual({
      repo: "kestrel-freight/depot",
      number: 12,
      title: "Move the depot list",
      url: "https://github.com/kestrel-freight/depot/pull/12",
      state: "open",
      createdAt: "2026-12-01T10:00:00Z",
      updatedAt: "2026-12-02T10:00:00Z",
      mergedAt: null,
      closedAt: null,
      author: "scout",
      additions: 10,
      deletions: 2,
      files: 3,
      conflicts: true,
      mergeState: "DIRTY",
      checks: "failure",
      review: "changes_requested",
      unresolved: 2,
      awaiting: 1,
    });
  });

  test("calls an open draft a draft, and fills what GitHub left out", () => {
    const got = PullRequests.from({
      ...node({ isDraft: true }),
      commits: { nodes: [] },
      reviewThreads: null,
      reviewDecision: null,
      author: null,
    });
    expect(got).toMatchObject({
      state: "draft",
      checks: "none",
      review: null,
      author: null,
      unresolved: 0,
    });
    expect(
      PullRequests.from(node({ state: "MERGED", isDraft: true })).state,
    ).toBe("merged");
  });
});

describe("PullRequests.sort", () => {
  test("puts open and draft first, then the most recently updated, keeping ties in order", () => {
    const pr = (id: string, state: string, updatedAt: string) => ({
      id,
      state,
      updatedAt,
    });
    const got = PullRequests.sort([
      pr("a", "merged", "2026-12-05T00:00:00Z"),
      pr("b", "open", "2026-12-01T00:00:00Z"),
      pr("c", "draft", "2026-12-03T00:00:00Z"),
      pr("d", "closed", "2026-12-05T00:00:00Z"),
    ]);
    expect(got.map((p) => p.id)).toEqual(["c", "b", "a", "d"]);
    expect(() => PullRequests.sort([pr("x", "open", "soon")])).toThrow(
      "Invalid isoformat string: 'soon'",
    );
  });
});

describe("PullRequests refs and queries", () => {
  test("matches owner/repository#number refs", () => {
    expect(PullRequests.REF.test("kestrel-freight/depot#12")).toBe(true);
    expect(PullRequests.REF.test("depot#12")).toBe(false);
  });

  test("asks for each linked pull request in one query", () => {
    const query = PullRequests.linkedQuery(["halcyon-labs/helpdesk#3"]);
    expect(query).toStartWith(
      '{p0: repository(owner: "halcyon-labs", name: "helpdesk") { pullRequest(number: 3) { number title',
    );
    expect(PullRequests.linkedQuery([])).toBe("{}");
  });

  test("names the last line gh wrote as the failure", () => {
    expect(
      PullRequests.failure("warning\nHTTP 401: Bad credentials\n").message,
    ).toBe("GitHub didn't answer: HTTP 401: Bad credentials");
    expect(PullRequests.failure(" ").message).toBe(
      "GitHub didn't answer: gh failed",
    );
  });
});
