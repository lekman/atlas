import { describe, expect, it } from "bun:test";

import { PullRequestNodes } from "./pull-request-nodes";

describe("PullRequestNodes", () => {
  it("reads open, draft, merged and closed", () => {
    expect(PullRequestNodes.state({ state: "OPEN" })).toBe("open");
    expect(PullRequestNodes.state({ state: "OPEN", isDraft: true })).toBe(
      "draft",
    );
    expect(PullRequestNodes.state({ state: "MERGED" })).toBe("merged");
    expect(PullRequestNodes.state({ state: "CLOSED" })).toBe("closed");
  });

  it("lists reviewers with their latest verdict, then those still asked", () => {
    const reviewers = PullRequestNodes.reviewers({
      latestReviews: {
        nodes: [
          { author: { login: "night-shift" }, state: "APPROVED" },
          { author: { login: "day-shift" }, state: "PENDING" },
        ],
      },
      reviewRequests: {
        nodes: [
          { requestedReviewer: { login: "night-shift" } },
          { requestedReviewer: { name: "yard-team" } },
        ],
      },
    });
    expect(reviewers).toEqual([
      { name: "night-shift", verdict: "approved" },
      { name: "yard-team", verdict: "requested" },
    ]);
  });

  it("names the checks that failed, once each", () => {
    const run = (name: string, conclusion: string) => ({ name, conclusion });
    expect(
      PullRequestNodes.checks({
        commits: {
          nodes: [
            {
              commit: {
                statusCheckRollup: {
                  state: "FAILURE",
                  contexts: {
                    nodes: [
                      run("Quality Gate", "FAILURE"),
                      run("Quality Gate", "FAILURE"),
                      run("Lint", "SUCCESS"),
                      run("Deploy", "TIMED_OUT"),
                      { context: "legacy/ci", state: "ERROR" },
                    ],
                  },
                },
              },
            },
          ],
        },
      }),
    ).toEqual({
      checks: "failure",
      failedChecks: ["Quality Gate", "Deploy", "legacy/ci"],
    });
    expect(PullRequestNodes.checks({})).toEqual({
      checks: "none",
      failedChecks: [],
    });
  });

  it("reads an odd shape as nothing", () => {
    expect(PullRequestNodes.nodes(7)).toEqual([]);
    expect(PullRequestNodes.login({ login: 4 })).toBeNull();
  });
});
