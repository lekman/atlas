import { expect, test } from "bun:test";
import { createFakeRuntime, Runtime } from "@atlas/runtime";

import { probe } from "./console/tests/probe";
import { useGitHub } from "./useGitHub";

test("starts with nothing read, with or without a repository", () => {
  const runtime = new Runtime(createFakeRuntime());
  const repository = { owner: "halcyon-labs", name: "yard-api" };
  for (const repo of [undefined, repository])
    expect(probe(() => useGitHub(runtime, repo))).toMatchObject({
      data: null,
      me: null,
      updatedAt: null,
    });
});
