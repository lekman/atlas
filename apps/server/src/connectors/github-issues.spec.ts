import { expect, test } from "bun:test";

import { GithubIssues } from "./github-issues";

test("the search is for one repository's open issues", () => {
  const path = GithubIssues.path({ owner: "halcyon-labs", repo: "yard-api" });
  const query = new URL(`https://x${path}`).searchParams;
  expect(query.get("q")).toBe("repo:halcyon-labs/yard-api is:issue is:open");
  expect(query.get("per_page")).toBe("30");
});

test("a name that would widen the search is refused", () => {
  const owner = "halcyon-labs";
  expect(GithubIssues.path({ owner, repo: "a is:pr" })).toBeUndefined();
  expect(GithubIssues.path({ owner: "a/b", repo: "c" })).toBeUndefined();
  expect(GithubIssues.path({ owner })).toBeUndefined();
});

test("an answer of another shape is none", () => {
  expect(GithubIssues.answer({ message: "no" })).toBeUndefined();
});
