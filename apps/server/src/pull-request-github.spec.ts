import { describe, expect, it } from "bun:test";

import { type GithubCommandRunner, GithubGraphql } from "./pull-request-github";

/** A runner that answers `auth token` and `api graphql`, and keeps every call. */
const runner = (graphql: string, exitCode = 0) => {
  const calls: { argumentsList: string[]; environment: object }[] = [];
  const run: GithubCommandRunner = async (argumentsList, environment) => {
    calls.push({ argumentsList, environment });
    return argumentsList[1] === "auth"
      ? { exitCode: 0, stdout: "invented-token\n" }
      : { exitCode, stdout: graphql };
  };
  return { run, calls };
};

describe("GithubGraphql", () => {
  it("asks as the account it is given, with that account's token", async () => {
    const { run, calls } = runner('{"data":{"r0":null}}');
    const github = new GithubGraphql("/bin/gh", run, () => 0);
    expect(await github.ask("query { x }", "yard-reader")).toEqual({
      r0: null,
    });
    await github.ask("query { y }", "yard-reader");
    expect(calls.map((c) => c.argumentsList.slice(1, 3))).toEqual([
      ["auth", "token"],
      ["api", "graphql"],
      ["api", "graphql"],
    ]);
    expect(calls[1]?.environment).toEqual({ GH_TOKEN: "invented-token" });
  });

  it("asks as gh's own account without a login", async () => {
    const { run, calls } = runner('{"data":{}}');
    await new GithubGraphql("gh", run).ask("query { x }", null);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.environment).toEqual({});
  });

  it("reads the data beside GitHub's not-found errors, and fails without any", async () => {
    const partial =
      '{"data":{"r0":{"nameWithOwner":"a/b"},"r1":null},"errors":[{"type":"NOT_FOUND","path":["r1"]}]}';
    const github = new GithubGraphql("gh", runner(partial, 1).run);
    expect(await github.ask("q", null)).toEqual({
      r0: { nameWithOwner: "a/b" },
      r1: null,
    });
    const forbidden =
      '{"data":{"r0":null,"r1":{"nameWithOwner":"a/b"}},"errors":[{"type":"FORBIDDEN","path":["r0"]}]}';
    await expect(
      new GithubGraphql("gh", runner(forbidden, 1).run).ask("q", null),
    ).rejects.toThrow("GitHub did not answer every part");
    const broken = new GithubGraphql("gh", runner("not json", 1).run);
    await expect(broken.ask("q", null)).rejects.toThrow(
      "GitHub did not answer",
    );
  });
});
