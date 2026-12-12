import { describe, expect, it } from "bun:test";

import { PullRequestWords } from "./pull-request-words";

describe("PullRequestWords", () => {
  it("names the state and the reference", () => {
    expect(PullRequestWords.state({ state: "merged" })).toBe("Merged");
    expect(
      PullRequestWords.reference({
        repository: "halcyon-labs/yard",
        number: 4,
      }),
    ).toBe("halcyon-labs/yard#4");
  });

  it("names the author, or says the account is gone", () => {
    expect(PullRequestWords.author({ author: "yard-bot" })).toBe(
      "Opened by yard-bot",
    );
    expect(PullRequestWords.author({ author: null })).toBe(
      "Opened by a deleted account",
    );
  });

  it("lists reviewers with what each did", () => {
    expect(PullRequestWords.reviewers({ reviewers: [] })).toBe(
      "No reviewers yet",
    );
    expect(
      PullRequestWords.reviewers({
        reviewers: [
          { name: "night-shift", verdict: "approved" },
          { name: "yard-team", verdict: "requested" },
        ],
      }),
    ).toBe("Reviewers: night-shift (approved), yard-team (requested)");
  });

  it("says how the checks stand, naming the failures", () => {
    const failed = PullRequestWords.checks({
      checks: "failure",
      failedChecks: ["Quality Gate", "Lint"],
    });
    expect(failed).toBe("Checks failed: Quality Gate, Lint");
    expect(
      PullRequestWords.checks({ checks: "failure", failedChecks: [] }),
    ).toBe("Checks failed");
    expect(
      PullRequestWords.checks({ checks: "pending", failedChecks: [] }),
    ).toBe("Checks running");
    expect(PullRequestWords.checks({ checks: "none", failedChecks: [] })).toBe(
      "No checks",
    );
    expect(
      PullRequestWords.checks({ checks: "success", failedChecks: [] }),
    ).toBe("Checks pass");
  });
});
