import { describe, expect, test } from "bun:test";
import { PullQueries } from "./pull-queries";
import { PullRequests } from "./pull-requests";

describe("PullQueries", () => {
  test("asks for one pull request by owner, repository and number", () => {
    const match = PullRequests.REF.exec("halcyon-labs/portal#42");
    expect(match).not.toBeNull();
    const args = PullQueries.one(match as RegExpExecArray);
    expect(args.slice(2)).toEqual([
      "-f",
      "o=halcyon-labs",
      "-f",
      "r=portal",
      "-F",
      "n=42",
    ]);
    expect(args[1]).toStartWith("query=query($o:String!,$r:String!,$n:Int!)");
  });

  test("searches a tracker key in the client's organisation", () => {
    const args = PullQueries.search("HAL-12", "halcyon-labs");
    expect(args[3]).toBe('q="HAL-12" org:halcyon-labs is:pr sort:updated-desc');
  });

  test("finds the nodes in either answer, and none in an empty one", () => {
    expect(
      PullQueries.nodes({ repository: { pullRequest: { number: 1 } } }, true),
    ).toEqual([{ number: 1 }]);
    expect(PullQueries.nodes({}, true)).toEqual([null]);
    expect(
      PullQueries.nodes({ search: { nodes: [{ number: 2 }] } }, false),
    ).toEqual([{ number: 2 }]);
    expect(PullQueries.nodes({}, false)).toEqual([]);
  });
});
