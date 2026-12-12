import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GitHubCli } from "./github-cli";

/** A stand-in for gh that prints its arguments, fails on "fail", and hangs on "hang". */
const folder = mkdtempSync(join(tmpdir(), "github-cli-"));
writeFileSync(
  join(folder, "gh"),
  `#!/bin/sh
case "$4" in
  fail) echo "first" >&2; echo "gh: Not Found (HTTP 404)" >&2; exit 1 ;;
  hang) sleep 5 ;;
esac
printf '{"args": "%s %s %s %s"}' "$1" "$2" "$3" "$4"
`,
);
chmodSync(join(folder, "gh"), 0o755);
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const gh = new GitHubCli(`${folder}:/usr/bin:/bin`, { HOME: folder });

describe("GitHubCli", () => {
  test("runs gh api graphql with the arguments, and gives what it printed", async () => {
    expect(await gh.graphql(["-f", "query={}"], 5)).toEqual({
      exitCode: 0,
      stdout: '{"args": "api graphql -f query={}"}',
      stderr: "",
    });
  });

  test("gives a failure's exit code and its error output", async () => {
    const run = await gh.graphql(["-f", "fail"], 5);
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toBe("first\ngh: Not Found (HTTP 404)\n");
  });

  test("fails in Python's words when gh runs too long or is not there", async () => {
    await expect(gh.graphql(["-f", "hang"], 0.3)).rejects.toThrow(
      "Command '['gh', 'api', 'graphql', '-f', 'hang']' timed out after 0.3 seconds",
    );
    await expect(new GitHubCli("/nowhere", {}).graphql([], 5)).rejects.toThrow(
      "[Errno 2] No such file or directory: 'gh'",
    );
  });
});
