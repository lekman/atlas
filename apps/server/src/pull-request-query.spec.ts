import { describe, expect, it } from "bun:test";

import { PullRequestQuery } from "./pull-request-query";
import { node } from "./tests/pull-request-fixtures";

describe("PullRequestQuery", () => {
  it("asks every candidate under its own alias", () => {
    const text = PullRequestQuery.text(
      [
        { owner: "halcyon-labs", name: "yard" },
        { owner: "kestrel-freight", name: "yard" },
      ],
      12,
    );
    expect(text).toContain(
      'r0: repository(owner: "halcyon-labs", name: "yard")',
    );
    expect(text).toContain('r1: repository(owner: "kestrel-freight"');
    expect(text).toContain("pullRequest(number: 12)");
  });

  it("reads each candidate's repository and pull request, in order", () => {
    const answers = PullRequestQuery.repositories(
      {
        r0: null,
        r1: { nameWithOwner: "kestrel-freight/yard", pullRequest: null },
      },
      3,
    );
    expect(answers).toEqual([
      null,
      { repository: "kestrel-freight/yard", pullRequest: null },
      null,
    ]);
  });

  it("makes a card, leaving the author out of the reviewers", () => {
    const at = new Date("2026-12-12T14:00:00.000Z");
    const card = PullRequestQuery.card("halcyon-labs/yard-api", node, at);
    expect(card).toMatchObject({
      repository: "halcyon-labs/yard-api",
      number: 12,
      state: "open",
      author: "yard-bot",
      reviewers: [],
      checks: "none",
      fetchedAt: "2026-12-12T14:00:00.000Z",
    });
    expect(
      PullRequestQuery.card("halcyon-labs/yard-api", { ...node, url: "x" }, at),
    ).toBeNull();
  });
});
