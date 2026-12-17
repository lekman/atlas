import { expect, test } from "bun:test";

import { GithubCalls } from "./github-calls";

test("only the Atlas server is told whose account is meant", () => {
  const repository = { owner: "halcyon-labs", name: "yard-api" };
  expect(GithubCalls.me(true, repository)).toBeNull();
  expect(GithubCalls.me(false, repository)).toEqual({ owner: "halcyon-labs" });
});

test("the name is asked for as often as the issues on the Atlas server, and hourly on claude.ai", () => {
  expect(GithubCalls.meEvery(false)).toBe(300_000);
  expect(GithubCalls.meEvery(true)).toBe(3_600_000);
});
