import { expect, test } from "bun:test";

import { GithubCalls } from "./github-calls";

test("only the Atlas server is told whose account is meant", () => {
  const repository = { owner: "halcyon-labs", name: "yard-api" };
  expect(GithubCalls.me(true, repository)).toBeNull();
  expect(GithubCalls.me(false, repository)).toEqual({ owner: "halcyon-labs" });
});
