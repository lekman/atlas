import { describe, expect, test } from "bun:test";

import { githubCommandLineMerger } from "./github-merger";

const sha = "0123456789abcdef0123456789abcdef01234567";
const repository = "example-org/sample-app";

describe("githubCommandLineMerger", () => {
  test("merges with the GitHub command line at the head commit", async () => {
    const ran: string[][] = [];
    const merger = githubCommandLineMerger("gh", async (argumentsList) => {
      ran.push(argumentsList);
      return { exitCode: 0 };
    });
    await merger.merge({ repository, number: 12, sha, method: "squash" });
    expect(ran).toEqual([
      [
        "gh",
        "pr",
        "merge",
        "12",
        "--repo",
        repository,
        "--squash",
        "--match-head-commit",
        sha,
      ],
    ]);
  });

  test("fails with the exit code when the command fails", async () => {
    const failing = githubCommandLineMerger("gh", async () => ({
      exitCode: 1,
    }));
    await expect(
      failing.merge({ repository, number: 12, sha, method: "merge" }),
    ).rejects.toThrow("exited with 1");
  });
});
